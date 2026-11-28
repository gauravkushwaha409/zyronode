import {
	addDays,
	daysRemainingUntil,
	GRACE_PERIOD_DAYS,
	getTrialWindow,
	TRIAL_DURATION_DAYS,
} from "../../helpers/billing-dates";
import type { BillingPlan } from "../../types/plan.types";
import type { CurrentSubscriptionQuery } from "../../types/subscription.types";
import { OverviewStatusHeader } from "./overview-status-header";
import { TrialProgress } from "./trial-progress";

type Subscription = CurrentSubscriptionQuery.ResponsePayload;

function buildProgress(
	subscription: Subscription | null,
	plan: BillingPlan | null,
) {
	if (subscription?.status === "trialing" && subscription.trial_ends_at) {
		const daysRemaining = daysRemainingUntil(
			new Date(subscription.trial_ends_at),
		);
		const { totalDays } = getTrialWindow(
			subscription.trial_ends_at,
			subscription.trial_used_at,
		);
		return {
			daysElapsed: Math.min(totalDays, Math.max(0, totalDays - daysRemaining)),
			totalDays,
		};
	}

	if (
		(subscription?.status === "past_due" ||
			subscription?.status === "suspended") &&
		subscription.past_due_at
	) {
		const graceEnd = addDays(
			new Date(subscription.past_due_at),
			GRACE_PERIOD_DAYS,
		);
		const daysRemaining = daysRemainingUntil(graceEnd);
		return {
			daysElapsed: Math.min(
				GRACE_PERIOD_DAYS,
				Math.max(0, GRACE_PERIOD_DAYS - daysRemaining),
			),
			totalDays: GRACE_PERIOD_DAYS,
		};
	}

	// Trial ended (the organization is back on Free): the whole bar is used.
	if (
		plan?.slug === "free" &&
		subscription?.status === "active" &&
		subscription.trial_used_at
	) {
		const { totalDays } = subscription.trial_ends_at
			? getTrialWindow(subscription.trial_ends_at, subscription.trial_used_at)
			: { totalDays: TRIAL_DURATION_DAYS };
		return { daysElapsed: totalDays, totalDays };
	}

	return null;
}

export function OverviewStatusCard({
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
	const progress = buildProgress(subscription, plan);

	return (
		<section className="rounded-[12px] border border-gray-300 bg-white-base py-5 px-6">
			<OverviewStatusHeader
				subscription={subscription}
				plan={plan}
				onUpgrade={onUpgrade}
				onResume={onResume}
				onManagePayment={onManagePayment}
				onManageBilling={onManageBilling}
			/>
			{progress && (
				<TrialProgress
					daysElapsed={progress.daysElapsed}
					totalDays={progress.totalDays}
				/>
			)}
		</section>
	);
}
