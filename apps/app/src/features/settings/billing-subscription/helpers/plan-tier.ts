import type { BillingPlan } from "../types/plan.types";
import { PLAN_DESCRIPTIONS } from "../types/plan-constants.types";

// A plan tier is sold as one row per billing interval. Plans in the same tier
// share the same name; unlike the display name, the key is not meant to be edited.

export function planTierKey(plan: Pick<BillingPlan, "name">) {
	return plan.name;
}

export interface PlanTier<P extends BillingPlan = BillingPlan> {
	key: string;
	plans: P[];
}

/**
 * Groups the API's plans by tier. Tiers are ordered by their cheapest price
 * (ties keep the API order) with contract-priced tiers last, so any plan the
 * API returns -- whatever its name -- is kept, in a sensible order.
 */
export function groupPlansByTier<P extends BillingPlan>(
	plans: P[],
): PlanTier<P>[] {
	const byKey = new Map<string, P[]>();
	for (const plan of plans) {
		const key = planTierKey(plan);
		byKey.set(key, [...(byKey.get(key) ?? []), plan]);
	}
	const lowestPrice = (tier: P[]) => Math.min(...tier.map((p) => p.price));
	return [...byKey.entries()]
		.map(([key, tierPlans]) => ({ key, plans: tierPlans }))
		.sort((a, b) => lowestPrice(a.plans) - lowestPrice(b.plans));
}

/** Tiers that can be bought or trialled online (all tiers from the API). */
export function selfServeTiers<P extends BillingPlan>(plans: P[]) {
	return groupPlansByTier(plans);
}

/** Marketing blurb for the tiers that have one; other tiers show none. */
export function planDescription(tierKey: string) {
	return PLAN_DESCRIPTIONS[tierKey] ?? "";
}
