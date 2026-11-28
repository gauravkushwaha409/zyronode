import { Badge, Button, Icon, Typography } from "@package/ui";
import { cn } from "@package/ui/lib/utils";
import {
	addDays,
	daysRemainingUntil,
	formatDate,
	formatLongDate,
	formatTrialDate,
	GRACE_PERIOD_DAYS,
	getTrialWindow,
} from "../../helpers/billing-dates";
import { planTierKey, selfServeTiers } from "../../helpers/plan-tier";
import { useBillingAccess } from "../../hooks/custom/use-billing-access";
import { useCancelScheduledDowngradeMutation } from "../../hooks/mutation/use-cancel-scheduled-downgrade.mutation";
import { useListBillingPlans } from "../../hooks/query/use-list-billing-plans.query";
import type { BillingPlan } from "../../types/plan.types";
import type { CurrentSubscriptionQuery } from "../../types/subscription.types";
import { ScheduledDeletionReminder } from "./scheduled-deletion-reminder";

type Subscription = CurrentSubscriptionQuery.ResponsePayload;

interface StatusView {
	badge: { label: string; variant: "success" | "warning" | "alert-shade" };
	title: string;
	startedLabel?: string;
	description: string;
	buttonText: string;
	/** No action button (e.g. Upgrade on the top self-serve plan). */
	hideButton?: boolean;
	/** False hides the trailing external-link icon (e.g. "Resume" is an
	 * in-app action, not a hand-off to an external page). Defaults true. */
	showIcon?: boolean;
	isPending?: boolean;
	onClick: (actions: StatusActions) => void;
}

interface StatusActions {
	onUpgrade: () => void;
	onResume: () => void;
	onManagePayment: () => void;
	onManageBilling: () => void;
	onCancelDowngrade: () => void;
}

function buildStatusView(
	subscription: Subscription | null,
	plan: BillingPlan | null,
	scheduledTargetPlan: BillingPlan | undefined,
	cancelDowngradePending: boolean,
	isTopSelfServePlan: boolean,
): StatusView {
	const isFree = plan?.slug === "free";
	// scheduled_downgrade_plan_id is dual-purpose on the backend -- same
	// tier + different interval means this is a cycle switch, not a real
	// downgrade to a cheaper plan (mirrors overview-details-card.tsx).
	const isCycleSwitch =
		scheduledTargetPlan != null &&
		plan != null &&
		scheduledTargetPlan.name === plan.name;

	if (subscription?.status === "suspended") {
		return {
			badge: { label: "Organization suspended", variant: "alert-shade" },
			title: `${GRACE_PERIOD_DAYS} Days Grace Period Ended`,
			description:
				"Your subscription payment could not be completed. Update your payment method in Stripe to restore access.",
			buttonText: "Update Payment",
			onClick: (a) => a.onManagePayment(),
		};
	}

	if (subscription?.status === "past_due") {
		const graceDaysRemaining = subscription.past_due_at
			? daysRemainingUntil(
					addDays(new Date(subscription.past_due_at), GRACE_PERIOD_DAYS),
				)
			: GRACE_PERIOD_DAYS;
		return {
			badge: { label: "Payment Failed", variant: "alert-shade" },
			title: "We couldn't charge your card",
			description: `We couldn't process your latest payment. You have ${graceDaysRemaining} day${graceDaysRemaining === 1 ? "" : "s"} left in your grace period before the organization is suspended.`,
			buttonText: "Manage Payment",
			onClick: (a) => a.onManageBilling(),
		};
	}

	if (subscription?.status === "trialing") {
		const planName = plan?.name ?? "trial";
		if (!subscription.trial_ends_at) {
			return {
				badge: { label: "Free Trial", variant: "success" },
				title: "Free trial active",
				description: `Your ${planName} subscription will begin unless you change your plan.`,
				buttonText: "Upgrade Plan",
				onClick: (a) => a.onUpgrade(),
			};
		}
		const trialEnd = new Date(subscription.trial_ends_at);
		const { start } = getTrialWindow(
			subscription.trial_ends_at,
			subscription.trial_used_at,
		);
		const daysLeft = subscription.trial_days_left ?? daysRemainingUntil(trialEnd);
		const endDate = formatTrialDate(trialEnd, false);
		return {
			badge: { label: "Free Trial", variant: "success" },
			startedLabel: `Started ${formatTrialDate(start)}`,
			title:
				daysLeft === 0
					? "Your free trial ends today"
					: `${daysLeft} day${daysLeft === 1 ? "" : "s"} left in your free trial`,
			description: `Your ${planName} trial ends on ${endDate}. After the trial, your workspace moves to the Free plan unless you purchase a plan.`,
			buttonText: "Upgrade Plan",
			onClick: (a) => a.onUpgrade(),
		};
	}

	if (subscription?.cancel_at_period_end) {
		const endDate = formatDate(subscription.current_period_end);
		const longEndDate = formatLongDate(subscription.current_period_end);
		return {
			badge: { label: "Cancellation Scheduled", variant: "warning" },
			title: endDate
				? plan
					? `${plan.name} Plan ends ${endDate}`
					: `Plan ends ${endDate}`
				: "Cancellation scheduled",
			description: longEndDate
				? `You keep full access until ${longEndDate}.`
				: "You keep full access until the end of the current billing cycle.",
			buttonText: "Resume",
			showIcon: false,
			onClick: (a) => a.onResume(),
		};
	}

	if (subscription?.scheduled_downgrade_plan_id != null) {
		const endDate = formatLongDate(subscription.current_period_end);
		if (isCycleSwitch) {
			return {
				badge: { label: "Monthly billing scheduled", variant: "warning" },
				title: endDate
					? `Switching to monthly billing on ${endDate}`
					: "Monthly billing scheduled",
				description:
					"Your billing cycle will switch to monthly at the end of the current billing period.",
				buttonText: "Choose plan",
				onClick: (a) => a.onUpgrade(),
			};
		}
		const targetPlanName = scheduledTargetPlan?.name ?? plan?.name ?? "new";
		return {
			badge: { label: "Downgrade Scheduled", variant: "warning" },
			title: `Downgrade to ${targetPlanName} Plan scheduled`,
			description: endDate
				? `Your current plan stays active until ${endDate}. Nothing changes before then.`
				: "Your current plan stays active until the end of the billing cycle. Nothing changes before then.",
			buttonText: "Cancel Downgrade",
			showIcon: false,
			isPending: cancelDowngradePending,
			onClick: (a) => a.onCancelDowngrade(),
		};
	}

	if (
		subscription?.status === "cancelled" ||
		subscription?.status === "expired"
	) {
		// A cancelled/expired subscription keeps its old plan_id (the backend
		// never resets it), so without this branch it falls through to the
		// generic "Active" badge below and misrepresents a dead subscription
		// as healthy.
		return {
			badge: { label: "Subscription ended", variant: "alert-shade" },
			title: "Your subscription has ended",
			description: "Choose a plan to reactivate your organization.",
			buttonText: "Choose plan",
			onClick: (a) => a.onUpgrade(),
		};
	}

	if (isFree && subscription?.trial_used_at != null) {
		const trialStart = subscription.trial_ends_at
			? getTrialWindow(subscription.trial_ends_at, subscription.trial_used_at)
					.start
			: new Date(subscription.trial_used_at);
		return {
			badge: { label: "Free Trial Ended", variant: "alert-shade" },
			startedLabel: `Started ${formatTrialDate(trialStart)}`,
			title: "Your free trial has ended",
			description:
				"Choose a plan to reactivate your organization. Your conversations, agents and knowledge base are all still here.",
			buttonText: "Upgrade Plan",
			onClick: (a) => a.onUpgrade(),
		};
	}

	if (isFree) {
		return {
			badge: { label: "Active", variant: "success" },
			title: "Current Plan",
			description: "Manage your plan at any time.",
			buttonText: "Choose Plan",
			onClick: (a) => a.onUpgrade(),
		};
	}

	return {
		badge: { label: "Active", variant: "success" },
		title: "Current Plan",
		description: "Renews automatically. Changes are prorated to the day.",
		buttonText: "Upgrade Plan",
		// Nothing to upgrade to online from the highest self-serve tier; the
		// contact-sales tier is reached from Choose plan, not this button.
		hideButton: isTopSelfServePlan,
		onClick: (a) => a.onUpgrade(),
	};
}

export function OverviewStatusHeader({
	subscription,
	plan,
	onUpgrade,
	onResume,
	onManagePayment,
	onManageBilling,
}: {
	subscription: Subscription | null;
	plan: BillingPlan | null;
	onUpgrade: () => void;
	onResume: () => void;
	onManagePayment: () => void;
	onManageBilling: () => void;
}) {
	// Choose Plan, Resume and Manage Payment all need Manage billing.
	const { access } = useBillingAccess();
	const { data: plansResponse } = useListBillingPlans();
	const cancelScheduledDowngrade = useCancelScheduledDowngradeMutation();
	const plans = plansResponse?.data?.data ?? [];
	const scheduledTargetPlan =
		subscription?.scheduled_downgrade_plan_id != null
			? plans.find((p) => p.id === subscription.scheduled_downgrade_plan_id)
			: undefined;
	const tiers = selfServeTiers(plans);
	const isTopSelfServePlan =
		plan != null &&
		tiers.length > 0 &&
		tiers[tiers.length - 1]?.key === planTierKey(plan);
	const view = buildStatusView(
		subscription,
		plan,
		scheduledTargetPlan,
		cancelScheduledDowngrade.isPending,
		isTopSelfServePlan,
	);
	// Only a downgrade to Free that was agreed to delete data carries the
	// acknowledgement; a cycle switch to monthly never does.
	const showDeletionReminder =
		subscription?.scheduled_downgrade_plan_id != null &&
		subscription.data_deletion_acknowledged &&
		scheduledTargetPlan?.slug === "free" &&
		!subscription.cancel_at_period_end;
	const isFreeNoIssues =
		plan?.slug === "free" && subscription?.trial_used_at == null;
	const freePlanStart =
		subscription?.current_period_start ?? subscription?.created_at;

	return (
		<div className="flex flex-col gap-4">
			<div
				className={cn(
					"flex   justify-between",
					isFreeNoIssues ? "items-center" : "items-start",
				)}
			>
				{isFreeNoIssues ? (
					<div className="flex items-center gap-3">
						<Badge variant={view.badge.variant} className="h-5.5 text-xs">
							{view.badge.label}
						</Badge>
						{freePlanStart && (
							<Typography.T5 weight="medium" className=" text-gray-500">
								Started {formatTrialDate(new Date(freePlanStart))}
							</Typography.T5>
						)}
					</div>
				) : (
					<div className="flex flex-col gap-1">
						{view.startedLabel ? (
							<div className="mb-4 flex items-center gap-3">
								<Badge variant={view.badge.variant} className="h-5.5 text-xs">
									{view.badge.label}
								</Badge>
								<Typography.T5 weight="medium" className="text-gray-500">
									{view.startedLabel}
								</Typography.T5>
							</div>
						) : (
							<Badge variant={view.badge.variant} className="h-5.5 text-xs">
								{view.badge.label}
							</Badge>
						)}
						<Typography.H6
							weight="semibold"
							className={cn("text-gray-950", !view.startedLabel && "mt-4")}
						>
							{view.title}
						</Typography.H6>
						<Typography.T4 className=" max-w-xl text-gray-500">
							{view.description}
						</Typography.T4>
					</div>
				)}
				{access === "full" && !view.hideButton && (
					<Button
						className="w-fit"
						isPending={view.isPending ?? false}
						onClick={() =>
							view.onClick({
								onUpgrade,
								onResume,
								onManagePayment,
								onManageBilling,
								onCancelDowngrade: () => cancelScheduledDowngrade.mutate(),
							})
						}
					>
						<Typography.T5 weight="medium">{view.buttonText}</Typography.T5>
						{view.showIcon !== false && (
							<Icon name="send-to-customer" className="h-4 w-4 " />
						)}
					</Button>
				)}
			</div>
			{showDeletionReminder && subscription && (
				<ScheduledDeletionReminder
					deletionDate={formatDate(subscription.current_period_end)}
					canCancel={access === "full"}
					isCancelling={cancelScheduledDowngrade.isPending}
					onCancel={() => cancelScheduledDowngrade.mutate()}
				/>
			)}
		</div>
	);
}
