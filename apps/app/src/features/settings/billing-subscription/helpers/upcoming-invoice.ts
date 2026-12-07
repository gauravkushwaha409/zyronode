import type { BillingPlan } from "../types/plan.types";
import type { CurrentSubscriptionQuery } from "../types/subscription.types";
import { formatMinorUnits } from "./format-money";

type Subscription = CurrentSubscriptionQuery.ResponsePayload;

export type UpcomingInvoice =
	| { kind: "none"; reason: "free" | "cancelled" | "trial" | "unavailable" }
	| {
			kind: "scheduled";
			plan: BillingPlan;
			date: string | null;
			state: "active" | "past_due";
	  };

/**
 * Derives the next payment from the current subscription and plan catalogue.
 * The backend has no upcoming-invoice endpoint, so this is the plan list price
 * for the next billing date: discounts, proration and tax are not included.
 * A trial needs no card and falls back to Free when it ends unless the user
 * chooses a plan, so a trialing subscription has no scheduled invoice.
 */
export function getUpcomingInvoice(
	subscription: Subscription | null,
	plan: BillingPlan | null,
	plans: BillingPlan[],
): UpcomingInvoice {
	if (!subscription || !plan) return { kind: "none", reason: "unavailable" };
	if (subscription.status === "trialing") {
		return { kind: "none", reason: "trial" };
	}
	if (plan.slug === "free" || plan.price <= 0) {
		return { kind: "none", reason: "free" };
	}

	const { status } = subscription;
	if (
		status === "cancelled" ||
		status === "expired" ||
		status === "suspended" ||
		subscription.cancel_at_period_end
	) {
		return { kind: "none", reason: "cancelled" };
	}

	// A scheduled downgrade or cycle switch takes effect at renewal, so the
	// next charge is for the target plan.
	const target =
		subscription.scheduled_downgrade_plan_id != null
			? plans.find((p) => p.id === subscription.scheduled_downgrade_plan_id)
			: undefined;
	const nextPlan = target ?? plan;
	if (nextPlan.slug === "free" || nextPlan.price <= 0) {
		return { kind: "none", reason: "free" };
	}

	return {
		kind: "scheduled",
		plan: nextPlan,
		date: subscription.current_period_end,
		state: status === "past_due" ? "past_due" : "active",
	};
}

/** "October 12, 2026" from an ISO timestamp. */
export function formatInvoiceDate(value: string) {
	return new Date(value).toLocaleDateString("en-US", {
		month: "long",
		day: "numeric",
		year: "numeric",
	});
}

/** "Includes {code}: −{amount}" (U+2212 minus), in the invoice currency. */
export function discountLabel(
	discount: { code: string; amount: number },
	currency: string,
) {
	return `Includes ${discount.code}: −${formatMinorUnits(discount.amount, currency)}`;
}

/** "{name} ({rate}%)", e.g. "Sales tax (8.5%)". */
export function taxLabel(tax: { name: string; rate_percent: number }) {
	return `${tax.name} (${tax.rate_percent}%)`;
}
