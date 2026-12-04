import type Stripe from "stripe";

export type PlanInterval = "monthly" | "annually";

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
