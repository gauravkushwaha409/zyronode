import type Stripe from "stripe";
import type { PlanInterval } from "./plan-variant";
import { subscriptionItem } from "./plan-variant";
import { ScheduledChange } from "./services/subscription-schedule.service";

export type NotScheduledReason =
	| "no_paid_subscription"
	| "trialing"
	| "cancels_at_period_end"
	| "payment_pending"
	| "suspended"
	| "ended"
	| "downgrade_to_free_scheduled";

function iso(seconds: number | null | undefined) {
	return seconds ? new Date(seconds * 1000).toISOString() : null;
}

/** Why Stripe has no next invoice, or null when one is coming. */
export function notScheduledReason(
	organization: { stripeSubscriptionId: string | null },
	sub: Stripe.Subscription | null,
	change: ScheduledChange | null,
): { reason: NotScheduledReason; ends_at: string | null } | null {
	if (!sub || !organization.stripeSubscriptionId)
		return { reason: "no_paid_subscription", ends_at: null };
	if (sub.status === "trialing") return { reason: "trialing", ends_at: null };
	// An ended subscription may still carry the cancellation or Free flag.
	if (sub.status === "canceled" || sub.status === "incomplete_expired")
		return { reason: "ended", ends_at: null };
	const periodEnd = iso(
		sub.cancel_at ?? subscriptionItem(sub)?.current_period_end,
	);
	if (change?.kind === "downgrade_to_free")
		return {
			reason: "downgrade_to_free_scheduled",
			ends_at: change.effectiveAt.toISOString(),
		};
	if (sub.cancel_at_period_end)
		return { reason: "cancels_at_period_end", ends_at: periodEnd };
	if (sub.status === "past_due")
		return { reason: "payment_pending", ends_at: null };
	if (sub.status === "paused") return { reason: "suspended", ends_at: null };
	return null;
}

/** `tax_rate` and `discount` are ids unless Stripe expanded them. */
/* biome-ignore lint/suspicious/noExplicitAny: expanded objects are not in the typed unions */
function discountCode(discount: any): string {
	if (typeof discount === "string") return discount;
	const coupon = discount?.source?.coupon ?? discount?.coupon;
	if (coupon && typeof coupon !== "string") return coupon.name ?? coupon.id;
	return coupon ?? discount?.id ?? "";
}

export function toUpcomingInvoice(
	preview: Stripe.Invoice,
	interval: PlanInterval,
	change: { plan_name: string; effective_at: string } | null,
) {
	const lines = preview.lines.data.map((line) => ({
		description: line.description ?? "",
		amount: line.amount,
		period_start: iso(line.period?.start),
		period_end: iso(line.period?.end),
	}));
	// stripe@23 types `tax_rate_details.tax_rate` as an id string and the API
	// does not expand it, so the tax's name, rate and jurisdiction are not
	// available here: they get neutral placeholders. Amount and inclusivity
	// are real.
	const taxes = (preview.total_taxes ?? []).map((tax) => ({
		name: "Tax",
		rate_percent: 0,
		jurisdiction: null,
		amount: tax.amount,
		inclusive: tax.tax_behavior === "inclusive",
	}));
	const first = preview.lines.data[0]?.period;
	return {
		scheduled: true as const,
		currency: preview.currency,
		due_date: iso(preview.next_payment_attempt ?? preview.period_end) ?? "",
		period_start: iso(first?.start ?? preview.period_start) ?? "",
		period_end: iso(first?.end ?? preview.period_end) ?? "",
		billing_cycle: interval,
		lines,
		discounts: (preview.total_discount_amounts ?? []).map((d) => ({
			code: discountCode(d.discount),
			amount: d.amount,
		})),
		taxes,
		tax_calculated: preview.automatic_tax?.enabled ?? false,
		subtotal: preview.subtotal,
		total_excluding_tax: preview.total_excluding_tax ?? preview.total,
		tax_total: taxes.reduce((sum, t) => sum + t.amount, 0),
		total: preview.total,
		credit_applied: Math.max(0, preview.total - preview.amount_due),
		amount_due: preview.amount_due,
		scheduled_change: change,
	};
}
