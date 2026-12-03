import { z } from "zod";

/** Why no invoice is scheduled (`scheduled: false`). Branch on this code only. */
export const notScheduledReasonSchema = z.enum([
	"no_paid_subscription",
	"trialing",
	"cancels_at_period_end",
	"payment_pending",
	"suspended",
	"ended",
	/** A downgrade to Free is scheduled; `ends_at` is when the plan switches. */
	"downgrade_to_free_scheduled",
]);

export const upcomingInvoiceLineSchema = z.object({
	description: z.string(),
	amount: z.number(),
	period_start: z.string().nullable(),
	period_end: z.string().nullable(),
});

export const upcomingInvoiceDiscountSchema = z.object({
	code: z.string(),
	amount: z.number(),
});

export const upcomingInvoiceTaxSchema = z.object({
	name: z.string(),
	rate_percent: z.number(),
	jurisdiction: z.string().nullable(),
	amount: z.number(),
	inclusive: z.boolean(),
});

export const scheduledChangeSchema = z.object({
	plan_name: z.string(),
	effective_at: z.string(),
});

/** Money is in minor units of `currency`. */
export const scheduledUpcomingInvoiceSchema = z.object({
	scheduled: z.literal(true),
	currency: z.string(),
	due_date: z.string(),
	period_start: z.string(),
	period_end: z.string(),
	billing_cycle: z.enum(["monthly", "annually"]),
	lines: z.array(upcomingInvoiceLineSchema),
	discounts: z.array(upcomingInvoiceDiscountSchema),
	taxes: z.array(upcomingInvoiceTaxSchema),
	tax_calculated: z.boolean(),
	subtotal: z.number(),
	total_excluding_tax: z.number(),
	tax_total: z.number(),
	total: z.number(),
	credit_applied: z.number(),
	amount_due: z.number(),
	scheduled_change: scheduledChangeSchema.nullable(),
});

export const notScheduledUpcomingInvoiceSchema = z.object({
	scheduled: z.literal(false),
	reason: notScheduledReasonSchema,
	ends_at: z.string().nullable(),
});

export const upcomingInvoiceSchema = z.discriminatedUnion("scheduled", [
	scheduledUpcomingInvoiceSchema,
	notScheduledUpcomingInvoiceSchema,
]);
