import { z } from "zod";
import { email, makeOptional } from "./zod-helpers";

/** Wire shapes of the billing details endpoints. */

/** The address sent to the preview, to Pay and to the save call. */
export const billingAddressSchema = z.object({
	country: z.string().length(2),
	line1: z.string().optional(),
	line2: z.string().optional(),
	city: z.string().optional(),
	state: z.string().optional(),
	postal_code: z.string().optional(),
});

export const billingDetailsAddressSchema = z.object({
	country: z.string(),
	line1: z.string().nullable(),
	line2: z.string().nullable(),
	city: z.string().nullable(),
	state: z.string().nullable(),
	postal_code: z.string().nullable(),
});

/** Only the last 4 characters of a tax ID ever reach the browser. */
export const billingTaxIdSchema = z.object({
	type: z.string(),
	last4: z.string(),
	verification_status: z.string().nullable(),
});

export const billingDetailsSchema = z.object({
	company_name: z.string().nullable(),
	billing_contact_email: z.string().nullable(),
	address: billingDetailsAddressSchema.nullable(),
	tax_ids: z.array(billingTaxIdSchema),
	has_address: z.boolean(),
	automatic_tax_status: z.string().nullable(),
	/** The server setting: false means tax is not collected at all. */
	tax_enabled: z.boolean(),
});

export const savedTaxIdSchema = z.object({
	type: z.string().regex(/^[a-z0-9_]{2,64}$/),
	value: z.string().min(1).max(32),
});

export const saveBillingDetailsRequestSchema = z.object({
	company_name: z.string().max(255).nullable().optional(),
	billing_contact_email: z.string().max(255).nullable().optional(),
	address: billingAddressSchema,
	/** Omitted keeps the saved tax ID, `null` removes it, a value replaces it. */
	tax_id: savedTaxIdSchema.nullable().optional(),
});

export const TAX_ID_MAX_LENGTH = 32;

/**
 * The tax ID part of the Billing details form. Company name and address are
 * held by the Stripe Address Element, which reports them when complete.
 */
export const billingDetailsFormSchema = z
	.object({
		billingContactEmail: makeOptional(email.optional()),
		taxIdType: z.string().optional(),
		taxIdValue: z
			.string()
			.trim()
			.max(
				TAX_ID_MAX_LENGTH,
				`Tax / VAT ID cannot exceed ${TAX_ID_MAX_LENGTH} characters`,
			)
			.optional(),
		removeTaxId: z.boolean(),
	})
	.superRefine((values, ctx) => {
		if (values.removeTaxId) return;
		if (values.taxIdValue && !values.taxIdType) {
			ctx.addIssue({
				code: "custom",
				path: ["taxIdType"],
				message: "Choose the tax ID type.",
			});
		}
	});
