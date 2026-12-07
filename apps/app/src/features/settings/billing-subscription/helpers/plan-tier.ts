import type { BillingPlan } from "../types/plan.types";
import { PLAN_DESCRIPTIONS } from "../types/plan-constants.types";

// A plan tier is sold as one row per billing interval, with the interval
// appended to the slug (`starter-monthly`, `starter-annually`); `free` and
// `enterprise` have a single row. The slug minus that suffix is the tier's
// stable key and, unlike the display name, is not meant to be edited.
const INTERVAL_SUFFIX = /-(monthly|annually)$/;

export function planTierKey(plan: Pick<BillingPlan, "slug">) {
	return plan.slug.replace(INTERVAL_SUFFIX, "");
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
		.sort((a, b) => {
			const contact = (t: PlanTier<P>) => (t.plans[0]?.is_contact_sales ? 1 : 0);
			return (
				contact(a) - contact(b) || lowestPrice(a.plans) - lowestPrice(b.plans)
			);
		});
}

/** Tiers that can be bought or trialled online (everything but contact-sales). */
export function selfServeTiers<P extends BillingPlan>(plans: P[]) {
	return groupPlansByTier(plans.filter((p) => !p.is_contact_sales));
}

/** Marketing blurb for the tiers that have one; other tiers show none. */
export function planDescription(tierKey: string) {
	return PLAN_DESCRIPTIONS[tierKey] ?? "";
}
