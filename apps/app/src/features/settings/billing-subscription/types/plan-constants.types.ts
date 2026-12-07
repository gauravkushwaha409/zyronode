export type PlanKey = "free" | "starter" | "business";
export type Scenario =
	| "trial"
	| "trial-ended"
	| "free"
	| "paid"
	| "cancellation"
	| "downgrade"
	| "payment-failed"
	| "Organization suspended";

export const plansList = {
	free: {
		name: "Free",
		price: 0,
		description: "Everything you need to get started, free forever",
		features: [
			"5 agent seats during trial",
			"Live chat widget on 1 website",
			"AI replies with 100k trial tokens",
			"Knowledge base (100 articles)",
			"Knowledge base and canned replies",
		],
	},
	starter: {
		name: "Starter",
		price: 35,
		description: "Essential tools to manage customer conversations with ease",
		features: [
			"20 agent seats",
			"50,000 tracked visitors / mo",
			"1M AI tokens",
			"AI replies, summaries & routing",
			"Live chat + widget on 5 websites",
		],
	},
	business: {
		name: "Business",
		price: 149,
		description: "Advanced tools to scale your customer support",
		features: [
			"Unlimited agent seats",
			"250,000 tracked visitors / mo",
			"5M AI tokens",
			"Voice AI early access",
			"SSO, audit export & data residency",
		],
	},
} satisfies Record<
	PlanKey,
	{ name: string; price: number; description: string; features: string[] }
>;

/**
 * Plan-card blurbs by tier key (the slug without its interval suffix). The
 * seeded paid tier is `business` (shown as "Essentials" in the design), so
 * both keys carry the same blurb.
 */
export const PLAN_DESCRIPTIONS: Record<string, string> = {
	free: plansList.free.description,
	starter: plansList.starter.description,
	business: plansList.business.description,
	essentials: plansList.business.description,
	enterprise: "Powerful tools built for complex support operations",
};

export const scenarios: { key: Scenario; label: string; plan: PlanKey }[] = [
	{ key: "trial", label: "Free trial", plan: "starter" },
	{ key: "trial-ended", label: "Trial ended", plan: "starter" },
	{ key: "free", label: "Free plan", plan: "free" },
	{ key: "paid", label: "Paid plan", plan: "starter" },
	{ key: "cancellation", label: "Cancellation scheduled", plan: "starter" },
	{ key: "downgrade", label: "Downgrade scheduled", plan: "starter" },
	{ key: "payment-failed", label: "Payment Failed", plan: "starter" },
	{
		key: "Organization suspended",
		label: "Organization suspended",
		plan: "starter",
	},
];
