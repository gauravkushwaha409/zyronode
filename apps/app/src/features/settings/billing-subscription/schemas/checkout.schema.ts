import { z } from "zod";

/** Wire shapes of the in-app checkout endpoints (money is in cents). */

export const checkoutIntervalSchema = z.enum(["monthly", "annually"]);

export const checkoutPreviewSchema = z.object({
	plan_id: z.number(),
	plan_name: z.string(),
	interval: checkoutIntervalSchema,
	currency: z.string(),
	subtotal: z.number(),
	tax_amount: z.number().nullable(),
	total_due_today: z.number(),
	renewal_amount: z.number(),
	renewal_interval: z.string(),
	tax_status: z.enum(["not_collected", "needs_address", "calculated"]),
	discount_amount: z.number(),
});

export const checkoutNextActionSchema = z.enum([
	"confirm_payment",
	"confirm_setup",
	"none",
]);

/** Same shape for create, reuse and resume. */
export const checkoutAttemptSessionSchema = z.object({
	attempt_uuid: z.string(),
	next_action: checkoutNextActionSchema,
	client_secret: z.string().nullable(),
	amount_due: z.number(),
	currency: z.string(),
	expires_at: z.string(),
});

export const currentCheckoutAttemptSchema = z
	.object({
		attempt_uuid: z.string(),
		plan_id: z.number(),
		plan_name: z.string(),
		interval: checkoutIntervalSchema,
		amount_due: z.number(),
		currency: z.string(),
		created_at: z.string(),
		expires_at: z.string(),
		created_by_name: z.string().nullable(),
	})
	.nullable();

export const checkoutAttemptStatusSchema = z.enum([
	"open",
	"succeeded",
	"failed_replaced",
	"cancelled",
	"expired",
]);

export const cancelCheckoutAttemptSchema = z.object({
	attempt_uuid: z.string(),
	plan_id: z.number(),
	status: checkoutAttemptStatusSchema,
	closed_at: z.string().nullable(),
});

/** `errors` of a failed checkout call; branch on `code`, never on messages. */
export const checkoutErrorsSchema = z.object({
	code: z.string().optional(),
	status: checkoutAttemptStatusSchema.optional(),
	/** A refused preview carries the full-price summary. */
	summary: checkoutPreviewSchema.optional(),
});

/** Search params of the checkout route. */
export const checkoutSearchSchema = z.object({
	plan: z.coerce.number().int().positive().optional().catch(undefined),
	attempt: z.string().optional().catch(undefined),
});

/** Search params of the checkout-return route (Stripe adds its own). */
export const checkoutReturnSearchSchema = z.object({
	checkout: z.enum(["success", "cancelled"]).optional().catch(undefined),
	plan: z.coerce.number().int().positive().optional().catch(undefined),
	attempt: z.string().optional().catch(undefined),
	plan_change: z.coerce.string().optional().catch(undefined),
	payment_intent_client_secret: z.string().optional().catch(undefined),
	setup_intent_client_secret: z.string().optional().catch(undefined),
	redirect_status: z.string().optional().catch(undefined),
});
