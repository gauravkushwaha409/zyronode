import { z } from "zod";

/** Stripe's own invoice status, as stored. */
export const invoiceStatusSchema = z.enum([
	"draft",
	"open",
	"paid",
	"void",
	"uncollectible",
]);

/**
 * The status the member sees (CHATBOQ-2105), mapped by the server from the
 * Stripe state: open + failed attempt = failed, open past due = overdue, open
 * with a payment processing = pending, draft = upcoming. Also the
 * `display_status` list filter.
 */
export const invoiceDisplayStatusSchema = z.enum([
	"paid",
	"upcoming",
	"pending",
	"overdue",
	"failed",
	"void",
]);

/** One item of `GET /invoices/` and `GET /invoices/{uuid}`. Money in cents. */
export const invoiceSchema = z.object({
	uuid: z.string(),
	invoice_number: z.string().nullable(),
	status: invoiceStatusSchema,
	/** Absent until the backend ships it: derived from `status` instead. */
	display_status: invoiceDisplayStatusSchema.optional(),
	/** Stripe due date (else period end / next attempt, else issue date). */
	due_at: z.string().nullable().optional(),
	amount_due: z.number(),
	amount_paid: z.number(),
	currency: z.string(),
	period_start: z.string().nullable(),
	period_end: z.string().nullable(),
	hosted_invoice_url: z.string().nullable(),
	invoice_pdf_url: z.string().nullable(),
	issued_at: z.string().nullable(),
	discount_code: z.string().nullable(),
	discount_amount: z.number(),
	tax_amount: z.number(),
	invoice_type: z.string(),
	/** The line label ("1,000 AI actions x 3") of a `token_pack` invoice; null otherwise. */
	line_label: z.string().nullable(),
});

/** `errors.reason` of a declined retry (`invoice_payment_declined`, 402). */
export const invoiceDeclineReasonSchema = z.enum([
	"card_expired",
	"insufficient_funds",
	"authentication_required",
	"card_declined",
]);

/** `errors` of a failed `POST /invoices/{uuid}/pay`. */
export const payInvoiceErrorsSchema = z.object({
	code: z.string().optional(),
	decline_code: z.string().optional(),
	reason: invoiceDeclineReasonSchema.optional(),
});
