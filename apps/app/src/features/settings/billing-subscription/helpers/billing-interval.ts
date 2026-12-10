import type { BillingPlan } from "../types/plan.types";

// A plan's `price` is what is charged once per `interval`, so an annual plan's
// price is a per-year amount and must never be labelled "/month" (CI-189).
export function intervalSuffix(interval: BillingPlan["interval"]) {
	return interval === "annually" ? "/year" : "/month";
}

export function formatMoney(price: number, currency: string) {
	return new Intl.NumberFormat("en-US", {
		style: "currency",
		currency: currency.toUpperCase(),
	}).format(price / 100);
}
