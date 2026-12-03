import type { BillingPlan, BillingPlanLimit } from "../types/plan.types";

const LIMIT_NOUNS: Record<string, string> = {
	agents: "agents",
	storage_gb: "GB storage",
	storage_mb: "MB storage",
	teams: "teams",
	tickets: "tickets",
	roles: "roles",
	invitations: "invitations",
};

function limitNoun(featureKey: string) {
	return LIMIT_NOUNS[featureKey] ?? featureKey.replace(/_/g, " ");
}

function describeLimit({
	feature_key,
	limit_value,
	is_unlimited,
}: BillingPlanLimit) {
	if (is_unlimited) return `Unlimited ${limitNoun(feature_key)}`;
	if (limit_value === null) return null;
	return `${limit_value.toLocaleString()} ${limitNoun(feature_key)}`;
}

// What a plan card shows as the plan's key features: the limits that differ
// from tier to tier (agents, storage, teams) followed by the plan's own
// feature list, both straight from /plans. Features shared by every tier stay
// in the Compare Features table below the cards.
export function planHighlights(plan: BillingPlan) {
	const limits = plan.limits
		.map(describeLimit)
		.filter((line): line is string => line !== null);
	return [...limits, ...plan.features];
}
