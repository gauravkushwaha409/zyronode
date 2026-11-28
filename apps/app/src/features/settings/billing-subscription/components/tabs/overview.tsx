import { Badge, Button, Icon, Typography } from "@package/ui";
import { useNavigate, useParams } from "@tanstack/react-router";
import { useMemo } from "react";
import { useCurrentOrganizationSubscriptionQuery } from "@/features/organization/hooks/query";
import { useBillingNavigation } from "../../hooks/custom/use-billing-navigation";
import {
	useManagePaymentDialog,
	useReactivateSubscriptionDialog,
} from "../../hooks/dialog/use-subscription-dialog";
import { useCurrentSubscription } from "../../hooks/query/use-current-subscription.query";
import { useListBillingPlans } from "../../hooks/query/use-list-billing-plans.query";
import {
	AiActionsBanner,
	BillingDetailsBanner,
	OverviewDetailsCard,
	OverviewStatusCard,
	PaymentPendingCard,
	Usage,
} from "../overview";
import {
	OverviewCardError,
	OverviewSkeleton,
} from "../overview/overview-states";
import { SuspendedOrgUsage } from "../overview/suspended-org-usage";
import { TrialEndedBanner } from "../trial-ended-banner";

export function Overview() {
	const { organization: organizationId } = useParams({ strict: false });
	const organizationSubscriptionQuery = useCurrentOrganizationSubscriptionQuery(
		organizationId ?? "",
	);
	const navigate = useNavigate({
		from:
			"/$organization/settings/organization-settings/billing-and-subscription/",
	});
	const reactivateDialog = useReactivateSubscriptionDialog();
	const paymentDialog = useManagePaymentDialog();
	const { goToSettingsTab } = useBillingNavigation();

	// The plan can change outside this tab (a Super Admin grant, CI-544), so
	// opening Billing always reloads it instead of showing the cached one.
	const subscriptionQuery = useCurrentSubscription({
		refetchOnMount: "always",
	});
	const plansQuery = useListBillingPlans();
	const subscriptionResponse = subscriptionQuery.data;
	const plansResponse = plansQuery.data;

	const subscription = subscriptionResponse?.data?.data ?? null;
	const plans = plansResponse?.data?.data ?? [];
	const organizationPlan =
		organizationSubscriptionQuery.data?.data?.data?.plan ?? null;
	const currentPlan = useMemo(
		() =>
			organizationPlan
				? (plans.find((plan) => plan.slug === organizationPlan.slug) ?? null)
				: null,
		[organizationPlan, plans],
	);

	function onChoose() {
		navigate({
			to: "/$organization/settings/organization-settings/billing-and-subscription/choose-plan",
		});
	}

	const isSuspended = subscription?.status === "suspended";
	// After a trial the organization is on Free; the plan card keeps the plan
	// the trial ran on, which the backend names with the `ended` state
	// (`trialed_plan_id`; absent on an older API = Free card).
	const trialEndedPlan =
		subscription?.trial_state === "ended"
			? (plans.find((p) => p.id === subscription.trialed_plan_id) ?? null)
			: null;
	// Nothing about the plan is shown until the subscription and plans are
	// known: a skeleton while loading, an error with Retry when a read fails
	// (CI-703). Cached data (refetching in the background) shows at once.
	const isLoading =
		(subscriptionQuery.isPending && !subscription) ||
		(plansQuery.isPending && plans.length === 0) ||
		(Boolean(organizationId) && organizationSubscriptionQuery.isPending);
	const subscriptionFailed = !isLoading && !subscription;
	const planFailed = !isLoading && subscription != null && !currentPlan;

	if (isLoading) {
		return (
			<div className="py-6 px-11">
				<OverviewSkeleton />
			</div>
		);
	}

	return (
		<div className="py-6 px-11 space-y-6">
			<CurrentOrganizationSubscriptionCard
				organizationId={organizationId}
				query={organizationSubscriptionQuery}
			/>
			<div className="w-full">
				<div className="grid gap-6 lg:grid-cols-[1fr_320px]">
					<div className="flex flex-col gap-6 border border-red-500">
						<TrialEndedBanner />
						<BillingDetailsBanner />
						<AiActionsBanner />
						<PaymentPendingCard />
						{subscriptionFailed ? (
							<OverviewCardError
								title="Subscription unavailable"
								message="We couldn't load your subscription. Please try again."
								isRetrying={subscriptionQuery.isFetching}
								onRetry={() => subscriptionQuery.refetch()}
							/>
						) : (
							<OverviewStatusCard
								subscription={subscription}
								plan={currentPlan}
								onResume={() => reactivateDialog.open()}
								onManagePayment={() => paymentDialog.open()}
								onManageBilling={goToSettingsTab}
								onUpgrade={onChoose}
							/>
						)}
						{subscriptionFailed || planFailed ? (
							<OverviewCardError
								title="Plan details unavailable"
								message="We couldn't load your plan details. Please try again."
								isRetrying={subscriptionQuery.isFetching || plansQuery.isFetching}
								onRetry={() => {
									if (subscriptionFailed) subscriptionQuery.refetch();
									plansQuery.refetch();
								}}
							/>
						) : (
							<OverviewDetailsCard
								plan={currentPlan}
								subscription={subscription}
								onChoose={onChoose}
								onManageBilling={goToSettingsTab}
								trialEndedPlan={trialEndedPlan}
							/>
						)}
					</div>
					{isSuspended ? <SuspendedOrgUsage /> : <Usage />}
				</div>
			</div>
		</div>
	);
}

/**
 * Displays the current organization's subscription information.
 */
function CurrentOrganizationSubscriptionCard({
	organizationId,
	query,
}: {
	organizationId?: string;
	query: ReturnType<typeof useCurrentOrganizationSubscriptionQuery>;
}) {
	const subscription = query.data?.data?.data;

	if (!organizationId) {
		return (
			<section className="flex items-center gap-4 rounded-[12px] border border-gray-200 bg-white-base p-6">
				<SubscriptionStateIcon />
				<div>
					<Typography.T2 weight="semibold" className="text-gray-950">
						Organization not selected
					</Typography.T2>
					<Typography.T4 className="mt-1 text-gray-500">
						Select an organization to view its subscription and plan details.
					</Typography.T4>
				</div>
			</section>
		);
	}

	if (query.isPending) {
		return (
			<section className="rounded-[12px] border border-gray-200 bg-white-base p-6">
				<Typography.T3 className="text-gray-500">
					Loading current subscription…
				</Typography.T3>
			</section>
		);
	}

	if (query.isError) {
		return (
			<section className="flex items-center justify-between gap-4 rounded-[12px] border border-gray-200 bg-white-base p-6">
				<div className="flex items-center gap-4">
					<SubscriptionStateIcon />
					<div>
						<Typography.T2 weight="semibold" className="text-gray-950">
							Subscription unavailable
						</Typography.T2>
						<Typography.T4 className="mt-1 text-gray-500">
							We couldn&apos;t load this organization&apos;s subscription details.
						</Typography.T4>
					</div>
				</div>
				<Button
					variant="secondary"
					size="sm"
					rightIcon="refresh"
					isPending={query.isFetching}
					onClick={() => query.refetch()}
				>
					Retry
				</Button>
			</section>
		);
	}

	if (!subscription) {
		return (
			<section className="flex items-center gap-4 rounded-[12px] border border-gray-200 bg-white-base p-6">
				<SubscriptionStateIcon />
				<div>
					<Typography.T2 weight="semibold" className="text-gray-950">
						No active subscription
					</Typography.T2>
					<Typography.T4 className="mt-1 text-gray-500">
						This organization does not have an active plan yet.
					</Typography.T4>
				</div>
			</section>
		);
	}

	return (
		<section className="rounded-[12px] border border-gray-200 bg-white-base p-6">
			<div className="flex items-start justify-between gap-4">
				<div>
					<Typography.H5 weight="semibold" className="text-gray-950">
						{subscription.plan?.name ?? "No plan"}
					</Typography.H5>
					<Typography.T3 className="mt-1 text-gray-500">
						{subscription.name} subscription
					</Typography.T3>
				</div>
				<Badge variant="secondary">
					{subscription.subscriptionStatus ?? "Not subscribed"}
				</Badge>
			</div>
			{subscription.subscriptionPeriodEnd && (
				<Typography.T3 className="mt-4 text-gray-500">
					Current period ends on{" "}
					{new Intl.DateTimeFormat("en-US", {
						dateStyle: "medium",
					}).format(new Date(subscription.subscriptionPeriodEnd))}
				</Typography.T3>
			)}
		</section>
	);
}

function SubscriptionStateIcon() {
	return (
		<span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-500">
			<Icon name="plan" size={20} />
		</span>
	);
}
