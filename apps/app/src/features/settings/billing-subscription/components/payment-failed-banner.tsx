import { Button, Icon, Typography } from "@package/ui";
import {
	addDays,
	daysRemainingUntil,
	GRACE_PERIOD_DAYS,
} from "../helpers/billing-dates";
import { useBillingAccess } from "../hooks/custom/use-billing-access";
import { useBillingNavigation } from "../hooks/custom/use-billing-navigation";
import { useCurrentSubscription } from "../hooks/query/use-current-subscription.query";
import type { CurrentSubscriptionQuery } from "../types/subscription.types";

/**
 * Days left before a past_due organization is suspended: from the server's
 * `grace_period_ends_at`, else `past_due_at` plus the grace period.
 */
export function graceDaysLeft(
	subscription: Pick<
		CurrentSubscriptionQuery.ResponsePayload,
		"grace_period_ends_at" | "past_due_at"
	>,
) {
	if (subscription.grace_period_ends_at) {
		return daysRemainingUntil(new Date(subscription.grace_period_ends_at));
	}
	if (subscription.past_due_at) {
		return daysRemainingUntil(
			addDays(new Date(subscription.past_due_at), GRACE_PERIOD_DAYS),
		);
	}
	return GRACE_PERIOD_DAYS;
}

const days = (count: number) => `${count} ${count === 1 ? "day" : "days"}`;

/**
 * App-wide notice while the latest payment has failed (CHATBOQ-2112). Only
 * members who can see billing load the subscription, so nobody else sends
 * the refused request or sees the banner.
 */
export function PaymentFailedBanner() {
	const { access, isLoading } = useBillingAccess();
	const canView = !isLoading && access !== "blocked";
	const { data } = useCurrentSubscription({ enabled: canView });
	const { goToOverview } = useBillingNavigation();
	const subscription = canView ? data?.data?.data : undefined;

	if (subscription?.status !== "past_due") return null;
	const left = graceDaysLeft(subscription);

	return (
		<div className="shrink-0 px-6 pt-4">
			<div
				role="alert"
				className="flex flex-wrap items-center gap-4 rounded-[8px] border border-alert-100 bg-alert-25 px-6 py-5"
			>
				<div className="flex min-w-0 flex-1 items-start gap-4">
					<Icon
						name="alert"
						size={24}
						className="shrink-0 text-alert-500"
						aria-hidden="true"
					/>
					<div className="flex min-w-0 flex-col gap-0.5">
						<Typography.T3 weight="semibold" className="text-alert-600">
							Payment failed. Organization is in {days(left)} grace period
						</Typography.T3>
						<Typography.T3 className="text-alert-500">
							We couldn't process your latest payment. You have {days(left)} left in
							your grace period before the organization is suspended.
						</Typography.T3>
					</div>
				</div>
				<Button
					size="xs"
					variant="gray"
					className="shrink-0"
					onClick={() => goToOverview()}
				>
					Update Payment
					<Icon name="send-to-customer" size={16} />
				</Button>
			</div>
		</div>
	);
}
