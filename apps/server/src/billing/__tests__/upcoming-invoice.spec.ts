import Stripe from "stripe";
import { describe, expect, it } from "vitest";
import {
	notScheduledReason,
	toUpcomingInvoice,
} from "../upcoming-invoice.mapper";
import { build } from "./lifecycle-harness";
import { subscription, subscriptionSchedule } from "./fakes";

/* biome-ignore lint/suspicious/noExplicitAny: loose Stripe fixtures */
const sub = (o: Record<string, any> = {}) => subscription(o) as never;
const org = { stripeSubscriptionId: "sub_1" };
const PERIOD_END_ISO = new Date(1767225600 * 1000).toISOString();

describe("notScheduledReason", () => {
	it("no subscription", () => {
		expect(notScheduledReason(org, null, null)).toEqual({
			reason: "no_paid_subscription",
			ends_at: null,
		});
	});
	it("trialing", () => {
		expect(notScheduledReason(org, sub({ status: "trialing" }), null)).toEqual({
			reason: "trialing",
			ends_at: null,
		});
	});
	it("downgrade to free scheduled", () => {
		const change = {
			kind: "downgrade_to_free",
			planId: "plan-free",
			interval: "monthly",
			effectiveAt: new Date(1767225600 * 1000),
		} as const;
		expect(
			notScheduledReason(org, sub({ cancel_at_period_end: true }), change),
		).toEqual({
			reason: "downgrade_to_free_scheduled",
			ends_at: PERIOD_END_ISO,
		});
	});
	it("cancels at period end", () => {
		expect(
			notScheduledReason(org, sub({ cancel_at_period_end: true }), null),
		).toEqual({ reason: "cancels_at_period_end", ends_at: PERIOD_END_ISO });
	});
	it("payment pending", () => {
		expect(notScheduledReason(org, sub({ status: "past_due" }), null)).toEqual({
			reason: "payment_pending",
			ends_at: null,
		});
	});
	it("suspended", () => {
		expect(notScheduledReason(org, sub({ status: "paused" }), null)).toEqual({
			reason: "suspended",
			ends_at: null,
		});
	});
	it("ended", () => {
		for (const status of ["canceled", "incomplete_expired"])
			expect(notScheduledReason(org, sub({ status }), null)).toEqual({
				reason: "ended",
				ends_at: null,
			});
	});
	it("ended wins over a cancellation or Free downgrade flag left on it", () => {
		const freeDowngrade = {
			kind: "downgrade_to_free",
			planId: "plan-free",
			interval: "monthly",
			effectiveAt: new Date(1767225600 * 1000),
		} as const;
		for (const status of ["canceled", "incomplete_expired"])
			for (const change of [null, freeDowngrade])
				expect(
					notScheduledReason(
						org,
						sub({ status, cancel_at_period_end: true }),
						change,
					),
				).toEqual({ reason: "ended", ends_at: null });
	});
	it("active subscription has a reason of null", () => {
		expect(notScheduledReason(org, sub(), null)).toBeNull();
	});
});

describe("toUpcomingInvoice", () => {
	it("maps a preview with a scheduled change", () => {
		const preview = {
			currency: "usd",
			period_end: 1767225600,
			next_payment_attempt: null,
			lines: {
				data: [
					{
						description: "Pro",
						amount: 3500,
						period: { start: 1767225600, end: 1769904000 },
					},
				],
			},
			total_discount_amounts: [],
			total_taxes: [],
			automatic_tax: { enabled: false },
			subtotal: 3500,
			total_excluding_tax: 3500,
			total: 3500,
			amount_due: 3000,
		};
		const effective_at = "2026-01-01T00:00:00.000Z";
		expect(
			toUpcomingInvoice(preview as never, "monthly", {
				plan_name: "Starter",
				effective_at,
			}),
		).toEqual({
			scheduled: true,
			currency: "usd",
			due_date: new Date(1767225600 * 1000).toISOString(),
			period_start: new Date(1767225600 * 1000).toISOString(),
			period_end: new Date(1769904000 * 1000).toISOString(),
			billing_cycle: "monthly",
			lines: [
				{
					description: "Pro",
					amount: 3500,
					period_start: new Date(1767225600 * 1000).toISOString(),
					period_end: new Date(1769904000 * 1000).toISOString(),
				},
			],
			discounts: [],
			taxes: [],
			tax_calculated: false,
			subtotal: 3500,
			total_excluding_tax: 3500,
			tax_total: 0,
			total: 3500,
			credit_applied: 500,
			amount_due: 3000,
			scheduled_change: { plan_name: "Starter", effective_at },
		});
	});
});

describe("toUpcomingInvoice taxes", () => {
	it("maps tax amounts and inclusivity, summing tax_total", () => {
		const preview = {
			currency: "usd",
			period_end: 1767225600,
			next_payment_attempt: null,
			lines: { data: [] },
			total_discount_amounts: [],
			total_taxes: [
				{ amount: 300, tax_behavior: "exclusive" },
				{ amount: 50, tax_behavior: "inclusive" },
			],
			automatic_tax: { enabled: true },
			subtotal: 1000,
			total_excluding_tax: 1000,
			total: 1350,
			amount_due: 1350,
		};
		const res = toUpcomingInvoice(preview as never, "annually", null);
		expect(res.taxes).toEqual([
			{
				name: "Tax",
				rate_percent: 0,
				jurisdiction: null,
				amount: 300,
				inclusive: false,
			},
			{
				name: "Tax",
				rate_percent: 0,
				jurisdiction: null,
				amount: 50,
				inclusive: true,
			},
		]);
		expect(res.tax_total).toBe(350);
		expect(res.tax_calculated).toBe(true);
	});
});

describe("SubscriptionLifecycleService.upcomingInvoice", () => {
	it("maps invoice_upcoming_none to ended", async () => {
		const { lifecycle, stripe } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(subscription());
		stripe.invoices.createPreview.mockRejectedValue(
			new Stripe.errors.StripeInvalidRequestError({
				type: "invalid_request_error",
				code: "invoice_upcoming_none",
				message: "none",
			}),
		);
		expect(await lifecycle.upcomingInvoice("u1", undefined)).toEqual({
			scheduled: false,
			reason: "ended",
			ends_at: PERIOD_END_ISO,
		});
	});

	it("rethrows other Stripe errors", async () => {
		const { lifecycle, stripe } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(subscription());
		stripe.invoices.createPreview.mockRejectedValue(
			new Stripe.errors.StripeInvalidRequestError({
				type: "invalid_request_error",
				code: "something_else",
				message: "boom",
			}),
		);
		await expect(lifecycle.upcomingInvoice("u1", undefined)).rejects.toThrow(
			"boom",
		);
	});

	it("workspace without subscription returns no_paid_subscription without calling Stripe", async () => {
		const { lifecycle, stripe, prisma } = await build();
		prisma.organization.findUnique.mockResolvedValue({
			id: "org-1",
			stripeSubscriptionId: null,
			plan: { id: "plan-free", slug: "free", serialId: 1 },
		});
		expect(await lifecycle.upcomingInvoice("u1", undefined)).toEqual({
			scheduled: false,
			reason: "no_paid_subscription",
			ends_at: null,
		});
		expect(stripe.subscriptions.retrieve).not.toHaveBeenCalled();
		expect(stripe.invoices.createPreview).not.toHaveBeenCalled();
	});

	it("previews the invoice with the scheduled downgrade's plan name", async () => {
		const { lifecycle, stripe } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(
			subscription({ schedule: subscriptionSchedule() }),
		);
		stripe.invoices.createPreview.mockResolvedValue({
			currency: "usd",
			period_end: 1767225600,
			next_payment_attempt: null,
			lines: { data: [] },
			total_discount_amounts: null,
			total_taxes: null,
			automatic_tax: { enabled: true },
			subtotal: 0,
			total_excluding_tax: 0,
			total: 0,
			amount_due: 0,
		});
		const res = await lifecycle.upcomingInvoice("u1", undefined);
		expect(stripe.invoices.createPreview).toHaveBeenCalledWith(
			expect.objectContaining({ subscription: "sub_1" }),
		);
		expect(res).toMatchObject({
			scheduled: true,
			scheduled_change: { plan_name: "Starter" },
		});
	});
});
