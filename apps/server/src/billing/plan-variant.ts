import type Stripe from "stripe";
import type { Plan } from "../generated/prisma/client";

export type PlanInterval = "monthly" | "annually";

export type StripePriceRef = Stripe.Price | string | null | undefined;

/** A plan at one billing interval: what a Stripe price sells. */
export interface PricedPlan {
	plan: Plan;
	interval: PlanInterval;
}

export type PlanChangeType =
	| "upgraded"
	| "downgrade_applied"
	| "cycle_switched_to_annual"
	| "cycle_switch_to_monthly_applied";

export const STRIPE_STATUS_MAP: Record<string, string> = {
	active: "active",
	trialing: "trialing",
	past_due: "past_due",
	unpaid: "past_due",
	incomplete: "past_due",
	incomplete_expired: "expired",
	canceled: "cancelled",
	paused: "suspended",
};

export function basePlanSlug(slug: string) {
	return slug.replace(/-(monthly|annually)$/, "");
}

/**
 * The portal catalog sells one row per billing interval. Plans are stored as
 * one row holding both prices, so each interval gets a stable numeric id:
 * `serialId * 2 - 1` for monthly and `serialId * 2` for annually.
 */
export function planVariantId(serialId: number, interval: PlanInterval) {
	return interval === "monthly" ? serialId * 2 - 1 : serialId * 2;
}

export function planVariantInterval(id: number): PlanInterval {
	return id % 2 === 1 ? "monthly" : "annually";
}

export function intervalForPrice(
	price: Stripe.Price | string | null | undefined,
): PlanInterval {
	const recurring = typeof price === "string" ? undefined : price?.recurring;
	return recurring?.interval === "year" ? "annually" : "monthly";
}

export function subscriptionItem(
	sub: Stripe.Subscription,
): Stripe.SubscriptionItem | undefined {
	return sub.items.data[0];
}

export function subscriptionPriceId(
	sub: Stripe.Subscription,
): string | undefined {
	const price = subscriptionItem(sub)?.price;
	return typeof price === "string" ? price : price?.id;
}

export function priceIdOf(price: StripePriceRef): string | undefined {
	return typeof price === "string" ? price : price?.id;
}

export function planRef(priced: PricedPlan) {
	return { planId: priced.plan.id, interval: priced.interval };
}

/**
 * The interval a price of `plan` bills at: the price's own `recurring`
 * interval when the object is at hand, else which of the plan's price-id
 * columns it is.
 */
export function pricedPlanInterval(
	plan: Plan,
	price: StripePriceRef,
): PlanInterval {
	if (typeof price !== "string" && price?.recurring)
		return intervalForPrice(price);
	return plan.stripeAnnualPriceId === priceIdOf(price) ? "annually" : "monthly";
}

function monthlyEquivalent({ plan, interval }: PricedPlan) {
	return interval === "annually" ? plan.annualPrice / 12 : plan.monthlyPrice;
}

/**
 * The history type of an applied price change. Shared by the endpoints and
 * the webhook, which write the same row for one change.
 */
export function classifyPlanChange(
	from: PricedPlan,
	to: PricedPlan,
): PlanChangeType {
	if (from.plan.id === to.plan.id) {
		if (from.interval === "monthly" && to.interval === "annually")
			return "cycle_switched_to_annual";
		if (from.interval === "annually" && to.interval === "monthly")
			return "cycle_switch_to_monthly_applied";
	}
	return monthlyEquivalent(to) < monthlyEquivalent(from)
		? "downgrade_applied"
		: "upgraded";
}
