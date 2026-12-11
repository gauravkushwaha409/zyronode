import { Badge, Button, Typography } from "@package/ui";
import { useNavigate, useParams } from "@tanstack/react-router";
import {
	useManagePaymentDialog,
	useReactivateSubscriptionDialog,
} from "../../hooks/dialog/use-subscription-dialog";
import { useCurrentSubscription } from "../../hooks/query/use-current-subscription.query";
import { useListBillingPlans } from "../../hooks/query/use-list-billing-plans.query";
import {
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
	const navigate = useNavigate({
		from:
			"/$organization/settings/organization-settings/billing-and-subscription/",
	});

	const reactivateDialog = useReactivateSubscriptionDialog();
	const paymentDialog = useManagePaymentDialog();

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
	const currentPlan = plans.find((plan) => plan.id === subscription?.plan_id) ?? null;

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
		(plansQuery.isPending && plans.length === 0);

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
			<OverviewDetailsCard
				plan={currentPlan}
				subscription={subscription}
				onChoose={onChoose}
				trialEndedPlan={trialEndedPlan}
			/>
			<div className="w-full">
				<div className="grid gap-6 lg:grid-cols-[1fr_320px]">
					<div className="flex flex-col gap-6 border border-red-500">
						<TrialEndedBanner />
						<PaymentPendingCard />
						{subscriptionFailed || planFailed ? (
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
								onUpgrade={onChoose}
							/>
						)}
						{subscriptionFailed || planFailed ? (
							<OverviewCardError
								title="Plan details unavailable"
								message="We couldn't load your plan details. Please try again."
								isRetrying={subscriptionQuery.isFetching || plansQuery.isFetching}
								onRetry={() => {
									if (subscriptionFailed)
										subscriptionQuery.refetch();
									plansQuery.refetch();
								}}
							/>
						) : (
							<OverviewDetailsCard
								plan={currentPlan}
								subscription={subscription}
								onChoose={onChoose}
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
