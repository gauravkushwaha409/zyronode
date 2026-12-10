import type { WorkspaceBillingPlan } from "../types/plan.types";
import { planTierKey, selfServeTiers } from "./plan-tier";

/**
 * The plans offered once a trial has ended: one per tier the workspace can
 * buy (`can_purchase`, the backend's answer), the plan the trial ran on first,
 * then the others cheapest first. A tier is offered on its monthly row when
 * that can be bought, else on the row that can.
 */
export function trialEndedOffer(
	plans: WorkspaceBillingPlan[],
	trialedPlanId: string | null | undefined,
): WorkspaceBillingPlan[] {
	const trialed = plans.find((plan) => plan.id === trialedPlanId);
	const offered = selfServeTiers(plans).flatMap(({ plans: tierPlans }) => {
		const buyable = tierPlans.filter((plan) => plan.can_purchase);
		const plan =
			buyable.find((p) => p.interval === "monthly") ?? buyable[0] ?? null;
		return plan ? [plan] : [];
	});
	if (!trialed) return offered;
	const key = planTierKey(trialed);
	return [
		...offered.filter((plan) => planTierKey(plan) === key),
		...offered.filter((plan) => planTierKey(plan) !== key),
	];
}
