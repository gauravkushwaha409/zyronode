import type { BillingPlan } from "../types/plan.types";
import type { CurrentSubscriptionQuery } from "../types/subscription.types";

/**
 * The amount an organization is paying right now for `plan`. A trial costs
 * nothing, so while the subscription is `trialing` the plan's list price must
 * not be shown as the current charge (CI-129). Otherwise it is the price paid
 * for the current period, which stays the old price after a plan price change
 * until the first renewal at the new price; the plan's list price is the
 * fallback when the backend does not send it.
 */
export function currentPlanPrice(
	plan: Pick<BillingPlan, "id" | "price">,
	subscription:
		| Pick<
				CurrentSubscriptionQuery.ResponsePayload,
				"status" | "plan_id" | "price_paid"
		  >
		| null
		| undefined,
) {
	if (subscription?.status === "trialing") return 0;
	if (subscription?.plan_id === plan.id && subscription.price_paid != null) {
		return subscription.price_paid;
	}
	return plan.price;
}
