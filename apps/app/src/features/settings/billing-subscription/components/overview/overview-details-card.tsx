import { Badge, Button, Icon, Typography } from "@package/ui";
import { useMemo } from "react";
import { formatLongDate, getTrialWindow } from "../../helpers/billing-dates";
import { currentPlanPrice } from "../../helpers/plan-price";
import { planDescription, planTierKey } from "../../helpers/plan-tier";
import { useBillingAccess } from "../../hooks/custom/use-billing-access";
import {
	useScheduleSwitchToMonthlyDialog,
	useSubscriptionCancelDialog,
	useSwitchToAnnualDialog,
} from "../../hooks/dialog/use-subscription-dialog";
import { useCancelScheduledCycleSwitchMutation } from "../../hooks/mutation/use-cancel-scheduled-cycle-switch.mutation";
import { useListBillingPlans } from "../../hooks/query/use-list-billing-plans.query";
import { useListInvoices } from "../../hooks/query/use-list-invoices.query";
import type { BillingPlan } from "../../types/plan.types";
import type { CurrentSubscriptionQuery } from "../../types/subscription.types";
import { AppliedCouponSection } from "./applied-coupon-section";

type Subscription = CurrentSubscriptionQuery.ResponsePayload;

export function OverviewDetailsCard({
	plan,
	subscription,
	onChoose,
	onManageBilling,
	trialEndedPlan = null,
}: {
	plan: BillingPlan | null;
	subscription: Subscription | null;
	onChoose: () => void;
	onManageBilling: () => void;
	/** The plan the ended trial ran on; the card keeps showing it (CI-707). */
	trialEndedPlan?: BillingPlan | null;
}) {
	const isFree = plan?.slug === "free";
	// Cycle switches, Cancel subscription and Manage billing need Manage
	// billing; a view-only member gets none of them.
	const { access } = useBillingAccess();
	const canManage = access === "full";
	const cancelDialog = useSubscriptionCancelDialog();
	const switchToAnnualDialog = useSwitchToAnnualDialog();
	const scheduleSwitchToMonthlyDialog = useScheduleSwitchToMonthlyDialog();
	const cancelScheduledSwitch = useCancelScheduledCycleSwitchMutation();

	const { data: plansResponse } = useListBillingPlans();
	const plans = plansResponse?.data?.data ?? [];

	const isActivePaid =
		subscription?.status === "active" && !isFree && plan != null;
	const nothingElsePending =
		!subscription?.cancel_at_period_end &&
		subscription?.scheduled_downgrade_plan_id == null;

	const sameTierAnnual = useMemo(
		() =>
			plan
				? plans.find((p) => p.name === plan.name && p.interval === "annually")
				: undefined,
		[plans, plan],
	);
	const sameTierMonthly = useMemo(
		() =>
			plan
				? plans.find((p) => p.name === plan.name && p.interval === "monthly")
				: undefined,
		[plans, plan],
	);
	const scheduledTargetPlan = useMemo(
		() =>
			subscription?.scheduled_downgrade_plan_id != null
				? plans.find((p) => p.id === subscription.scheduled_downgrade_plan_id)
				: undefined,
		[plans, subscription],
	);
	// scheduled_downgrade_plan_id is dual-purpose on the backend -- same
	// tier + different interval means this is a cycle switch, not a real
	// downgrade to a cheaper plan.
	const isCycleSwitchScheduled =
		scheduledTargetPlan != null &&
		plan != null &&
		scheduledTargetPlan.name === plan.name;

	const canSwitchToAnnual =
		isActivePaid &&
		nothingElsePending &&
		plan?.interval === "monthly" &&
		sameTierAnnual != null;
	const canScheduleSwitchToMonthly =
		isActivePaid &&
		nothingElsePending &&
		plan?.interval === "annually" &&
		sameTierMonthly != null;

	if (trialEndedPlan) {
		return (
			<TrialEndedDetails
				plan={trialEndedPlan}
				subscription={subscription}
				onChoose={onChoose}
			/>
		);
	}

	if (!plan) return null;

	return (
		<section className="rounded-[12px] border border-gray-200 bg-white-base p-6 border border-red-500">
			<div className="flex flex-col gap-5 pb-5 border-b border-b-gray-300">
				<CardHead plan={plan} subscription={subscription} isFree={isFree} />
				<AppliedCouponSection subscription={subscription} plan={plan} />
				<PlanInfo isFree={isFree} plan={plan} subscription={subscription} />
				{canManage && canSwitchToAnnual && sameTierAnnual && (
					<CycleSwitchAction
						label={`Switch to annual billing and pay ${formatMoney(sameTierAnnual.price, sameTierAnnual.currency)}/year`}
						actionText="Switch"
						onAction={() =>
							switchToAnnualDialog.open({
								currentPlan: plan,
								targetPlan: sameTierAnnual,
							})
						}
					/>
				)}
				{canManage && canScheduleSwitchToMonthly && sameTierMonthly && (
					<CycleSwitchAction
						label="Prefer monthly billing?"
						actionText="Switch to monthly"
						onAction={() =>
							scheduleSwitchToMonthlyDialog.open({
								currentPlan: plan,
								targetPlan: sameTierMonthly,
							})
						}
					/>
				)}
				{canManage && isCycleSwitchScheduled && (
					<CycleSwitchAction
						label={`Switching to monthly billing on ${formatLongDate(subscription?.current_period_end) ?? "the next renewal"}`}
						actionText="Cancel switch"
						isPending={cancelScheduledSwitch.isPending}
						onAction={() => cancelScheduledSwitch.mutate()}
					/>
				)}
				<GenerateActionButton
					canManage={canManage}
					isFree={isFree}
					isScheduled={Boolean(
						subscription?.cancel_at_period_end ||
							subscription?.scheduled_downgrade_plan_id != null,
					)}
					onChoose={onChoose}
					onManageBilling={onManageBilling}
					onCancelSubscription={() => cancelDialog.open()}
				/>
			</div>

			<FeatureDetails plan={plan} onChoose={onChoose} />
		</section>
	);
}

/**
 * After the trial the organization is on Free, but the card keeps the plan
 * the trial ran on (Figma 10947-205962) at $0, with when the trial ran. The
 * only action is comparing plans: there is no paid subscription to cancel.
 */
function TrialEndedDetails({
	plan,
	subscription,
	onChoose,
}: {
	plan: BillingPlan;
	subscription: Subscription | null;
	onChoose: () => void;
}) {
	const description = planDescription(planTierKey(plan));
	const trialStart = subscription?.trial_ends_at
		? getTrialWindow(
				subscription.trial_ends_at,
				subscription.trial_used_at,
			).start.toISOString()
		: subscription?.trial_used_at;
	return (
		<section className="rounded-[12px] border border-gray-200 bg-white-base p-6">
			<div className="flex flex-col gap-5 pb-5 border-b border-b-gray-300">
				<div className="flex items-start justify-between">
					<div>
						<Typography.H5 weight="semibold" className="text-gray-950">
							{plan.name} Plan
						</Typography.H5>
						{description && (
							<Typography.T3 className="mt-1 text-gray-500">
								{description}
							</Typography.T3>
						)}
					</div>
					<div className="text-right">
						<Typography.H5 weight="bold" className="text-primary-600">
							{formatMoney(0, plan.currency)}
						</Typography.H5>
						<Typography.T2 className="text-gray-400">Trial ended</Typography.T2>
					</div>
				</div>
				<PlanInfoGrid
					infoList={[
						{
							label: "Trial started",
							value: formatLongDate(trialStart) ?? "—",
						},
						{
							label: "Billing cycle",
							value: plan.interval === "annually" ? "Yearly" : "Monthly",
						},
						{
							label: "Trial ended",
							value: formatLongDate(subscription?.trial_ends_at) ?? "—",
						},
					]}
				/>
				<Button variant="gray" size="sm" className="w-fit" onClick={onChoose}>
					Compare all features
				</Button>
			</div>
			<FeatureDetails plan={plan} onChoose={onChoose} />
		</section>
	);
}

function formatMoney(price: number, currency: string) {
	return new Intl.NumberFormat("en-US", {
		style: "currency",
		currency: currency.toUpperCase(),
	}).format(price);
}

interface CycleSwitchActionProps {
	label: string;
	actionText: string;
	onAction: () => void;
	isPending?: boolean;
}
function CycleSwitchAction({
	label,
	actionText,
	onAction,
	isPending = false,
}: CycleSwitchActionProps) {
	return (
		<div className="flex items-center justify-between rounded-[6px] border border-gray-200 bg-gray-50 px-3 py-2.5">
			<Typography.T5 className="text-gray-600">{label}</Typography.T5>
			<Button
				variant="ghost"
				size="xs"
				className="w-fit text-primary-600"
				isPending={isPending}
				onClick={onAction}
			>
				{actionText}
			</Button>
		</div>
	);
}

interface GenerateActionButtonProps {
	canManage: boolean;
	isFree: boolean;
	isScheduled: boolean;
	onChoose: () => void;
	onManageBilling: () => void;
	onCancelSubscription: () => void;
}
function GenerateActionButton({
	canManage,
	isFree,
	isScheduled,
	onChoose,
	onManageBilling,
	onCancelSubscription,
}: GenerateActionButtonProps) {
	if (isFree) {
		return (
			<Button variant={"gray"} className="w-fit" onClick={onChoose}>
				Compare all features
			</Button>
		);
	}
	if (isScheduled || !canManage) {
		return (
			<div className="flex gap-4">
				<Button variant="gray" size="sm" className="w-fit" onClick={onChoose}>
					Compare all features
				</Button>
				{canManage && (
					<Button
						variant="secondary"
						size="sm"
						className="w-fit"
						rightIcon="send-to-customer"
						onClick={onManageBilling}
					>
						Manage Billing
					</Button>
				)}
			</div>
		);
	}
	return (
		<div className="flex gap-4">
			<Button
				variant={"alert-shade"}
				size="sm"
				className="w-fit"
				onClick={onCancelSubscription}
			>
				Cancel Subscription
			</Button>
			<Button
				variant="secondary"
				size="sm"
				className="w-fit"
				rightIcon="send-to-customer"
				onClick={onManageBilling}
			>
				Manage Billing
			</Button>
		</div>
	);
}

interface CardHeadProps {
	plan: BillingPlan;
	subscription: Subscription | null;
	isFree: boolean;
}
function CardHead({ plan, subscription, isFree }: CardHeadProps) {
	const description = planDescription(planTierKey(plan));
	const isPastDue = subscription?.status === "past_due";
	const isSuspended = subscription?.status === "suspended";
	const displayPrice = currentPlanPrice(plan, subscription);
	return (
		<div className="flex items-start justify-between">
			<div>
				<Typography.H5 weight="semibold" className="text-gray-950">
					{plan.name} Plan{" "}
					{!isFree && (
						<span className="text-xs font-normal text-gray-500">(current)</span>
					)}
				</Typography.H5>
				{description && (
					<Typography.T3 className="mt-1 text-gray-500">{description}</Typography.T3>
				)}
			</div>
			<div className="text-right">
				<Typography.H5 weight="bold" className="text-primary-600">
					{new Intl.NumberFormat("en-US", {
						style: "currency",
						currency: plan.currency.toUpperCase(),
					}).format(displayPrice)}
				</Typography.H5>
				{/* Suspended: the badge sits right under the price (CI-701). */}
				{!isSuspended && (
					<Typography.T2 className="text-gray-400">
						{subscription?.status === "trialing"
							? "During Trial"
							: isFree
								? "Free"
								: subscription?.billing_cycle === "annually"
									? "Billed Yearly"
									: "Billed Monthly"}
					</Typography.T2>
				)}
				{isPastDue && (
					<Badge
						variant="warning"
						className="mt-1 flex items-center gap-1 rounded-full"
					>
						<span className="mr-1 flex h-2 w-2 shrink-0 items-center justify-center rounded-full bg-warning-600" />
						<Typography.T5 weight="medium" className="text-warning-600">
							Past Due
						</Typography.T5>
					</Badge>
				)}
				{isSuspended && (
					<Badge
						variant="alert"
						className="mt-1 flex items-center gap-1 rounded-full"
					>
						<span className="mr-1 flex h-2 w-2 shrink-0 items-center justify-center rounded-full bg-alert-600" />
						<Typography.T5 weight="medium" className="text-alert-600">
							Suspended
						</Typography.T5>
					</Badge>
				)}
			</div>
		</div>
	);
}

interface PlanInfoProps {
	isFree: boolean;
	plan: BillingPlan;
	subscription: Subscription | null;
}
/**
 * A suspended organization is blocked by its unpaid invoice, so the first
 * cell is what it owes rather than when the subscription started (CI-701).
 * Same query (and cache entry) as the suspended usage card.
 */
function SuspendedPlanInfo({ isFree, plan, subscription }: PlanInfoProps) {
	const { data: invoicesResponse } = useListInvoices({
		status: "open",
		limit: 1,
	});
	const invoice = invoicesResponse?.data?.data?.invoices?.[0];
	const amountDue = {
		label: "Amount due",
		value: invoice
			? formatMoney(invoice.amount_due / 100, invoice.currency)
			: "—",
	};
	return (
		<PlanInfoGrid
			infoList={buildPlanInfo(isFree, plan, subscription, amountDue)}
		/>
	);
}

function PlanInfo({ isFree, plan, subscription }: PlanInfoProps) {
	if (subscription?.status === "suspended") {
		return (
			<SuspendedPlanInfo isFree={isFree} plan={plan} subscription={subscription} />
		);
	}
	return (
		<PlanInfoGrid infoList={buildPlanInfo(isFree, plan, subscription, null)} />
	);
}

function buildPlanInfo(
	isFree: boolean,
	plan: BillingPlan,
	subscription: Subscription | null,
	firstCell: { label: string; value: string } | null,
) {
	// Starting a trial leaves current_period_start/end and billing_cycle as
	// they were on the previous (free) plan, so during a trial they are stale:
	// show the trial start and the trialled plan's cycle, and no renewal (the
	// trial ends instead of renewing).
	const isTrialing = subscription?.status === "trialing";
	const trialStart = subscription?.trial_ends_at
		? getTrialWindow(subscription.trial_ends_at, subscription.trial_used_at).start
		: null;
	const isAnnual = isTrialing
		? plan.interval === "annually"
		: subscription?.billing_cycle === "annually";
	const infoList = [
		firstCell ?? {
			label: "Subscription started",
			value: isTrialing
				? trialStart
					? (formatLongDate(trialStart.toISOString()) ?? "—")
					: "—"
				: (formatLongDate(subscription?.current_period_start) ?? "—"),
		},
		{
			label: "Billing cycle",
			value: isFree ? "Not Started" : isAnnual ? "Yearly" : "Monthly",
		},
		{
			// A scheduled cancellation keeps access through the period end
			// rather than renewing into it (CI-403).
			label: subscription?.cancel_at_period_end ? "Access until" : "Next renewal",
			value: isTrialing
				? "—"
				: (formatLongDate(subscription?.current_period_end) ?? "—"),
		},
	];
	return infoList;
}

function PlanInfoGrid({
	infoList,
}: {
	infoList: { label: string; value: string }[];
}) {
	return (
		<div className="grid grid-cols-3 gap-2 rounded-md bg-gray-50 p-4">
			{infoList.map((info) => (
				<div key={info.label} className="flex flex-col gap-1">
					<Typography.T4 className="text-gray-400">{info.label}</Typography.T4>
					<Typography.T4 weight="medium" className="text-gray-950">
						{info.value}
					</Typography.T4>
				</div>
			))}
		</div>
	);
}
interface FeatureDetailsProps {
	plan: {
		features: string[];
	};
	onChoose: () => void;
}
function FeatureDetails({ plan, onChoose }: FeatureDetailsProps) {
	return (
		<div className="pt-6">
			<Typography.T3 weight="semibold" className="text-gray-950">
				What&apos;s included in your plan
			</Typography.T3>
			<Typography.T5 className=" text-gray-500">
				Your organization has access to these features listed.
			</Typography.T5>
			<div className="mt-3 grid gap-x-4 gap-y-3 sm:grid-cols-2">
				{plan.features.slice(0, 4).map((feature) => (
					<div key={feature} className="flex items-center gap-3">
						<span className="flex size-[26px] shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-500">
							<Icon name="tick" className="h-4 w-4" />
						</span>
						<Typography.T5 className="text-gray-950 font-medium">
							{feature}
						</Typography.T5>
					</div>
				))}
			</div>
			<button
				type="button"
				onClick={onChoose}
				className="mt-4 flex w-fit items-center gap-1 text-primary-500 underline cursor-pointer"
			>
				<Typography.T5 weight="medium">View all features</Typography.T5>
				<Icon name="more" className="h-4 w-4" />
			</button>
		</div>
	);
}
