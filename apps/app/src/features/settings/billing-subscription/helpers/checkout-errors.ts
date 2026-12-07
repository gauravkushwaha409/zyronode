import type { APIError } from "@package/api-client";
import type { CheckoutErrors } from "../types/checkout.types";

/**
 * Stable machine codes from `error_code`. Messages are not a contract:
 * every branch below keys on the code only.
 */
export const CHECKOUT_ERROR_CODE = {
	INSUFFICIENT_PERMISSION: "INSUFFICIENT_PERMISSION",
	BILLING_MANAGE_REQUIRED: "billing_manage_required",
	BILLING_ACCESS_REMOVED: "billing_access_removed",
	SUBSCRIPTION_ALREADY_ACTIVE: "subscription_already_active",
	CHECKOUT_PLAN_UNAVAILABLE: "checkout_plan_unavailable",
	CHECKOUT_PLAN_FREE: "checkout_plan_free",
	CHECKOUT_PLAN_CONTACT_SALES: "checkout_plan_contact_sales",
	CHECKOUT_ATTEMPT_NOT_FOUND: "checkout_attempt_not_found",
	CHECKOUT_ATTEMPT_CLOSED: "checkout_attempt_closed",
	PAYMENT_PROVIDER_UNAVAILABLE: "payment_provider_unavailable",
	PLAN_CHANGE_PAYMENT_DECLINED: "plan_change_payment_declined",
	PLAN_CHANGE_PAYMENT_PENDING: "plan_change_payment_pending",
	PLAN_CHANGE_NOT_PENDING: "plan_change_not_pending",
	BILLING_DETAILS_REQUIRED: "billing_details_required",
	BILLING_ADDRESS_INVALID: "billing_address_invalid",
	TAX_ID_INVALID: "tax_id_invalid",
	UPCOMING_INVOICE_UNAVAILABLE: "upcoming_invoice_unavailable",
} as const;

export const CHECKOUT_EXPIRED_COPY =
	"This checkout has expired. Start a new one.";
export const CHECKOUT_CHANGED_COPY =
	"This checkout changed. Reload the page to see the current state.";
export const MISSING_ADDRESS_COPY = "Enter your billing address.";
const GENERIC_COPY = "Something went wrong. Try again in a minute.";

export function getErrorCode(
	error: Pick<APIError<string, CheckoutErrors>, "response"> | null | undefined,
): string | undefined {
	return error?.response?.data?.error_code ?? undefined;
}

const COPY_BY_CODE: Record<string, string> = {
	[CHECKOUT_ERROR_CODE.INSUFFICIENT_PERMISSION]:
		"You don't have permission to change billing.",
	[CHECKOUT_ERROR_CODE.BILLING_MANAGE_REQUIRED]:
		"You don't have permission to change billing.",
	[CHECKOUT_ERROR_CODE.BILLING_ACCESS_REMOVED]:
		"Your billing access was removed. Refresh the page.",
	[CHECKOUT_ERROR_CODE.SUBSCRIPTION_ALREADY_ACTIVE]:
		"Your workspace already has an active plan. Use Upgrade or Downgrade instead.",
	[CHECKOUT_ERROR_CODE.CHECKOUT_PLAN_UNAVAILABLE]:
		"This plan isn't available yet.",
	[CHECKOUT_ERROR_CODE.CHECKOUT_PLAN_FREE]: "The Free plan can't be purchased.",
	[CHECKOUT_ERROR_CODE.CHECKOUT_PLAN_CONTACT_SALES]:
		"This plan is available through our sales team.",
	[CHECKOUT_ERROR_CODE.CHECKOUT_ATTEMPT_NOT_FOUND]:
		"This checkout no longer exists.",
	[CHECKOUT_ERROR_CODE.CHECKOUT_ATTEMPT_CLOSED]: CHECKOUT_EXPIRED_COPY,
	[CHECKOUT_ERROR_CODE.PAYMENT_PROVIDER_UNAVAILABLE]:
		"Couldn't reach the payment provider. Nothing was charged. Try again in a minute.",
	[CHECKOUT_ERROR_CODE.PLAN_CHANGE_PAYMENT_DECLINED]:
		"Your card was declined for the prorated upgrade charge.",
	[CHECKOUT_ERROR_CODE.BILLING_DETAILS_REQUIRED]: MISSING_ADDRESS_COPY,
	[CHECKOUT_ERROR_CODE.BILLING_ADDRESS_INVALID]:
		"We couldn't verify this address. Check the postal code and country.",
	[CHECKOUT_ERROR_CODE.TAX_ID_INVALID]:
		"This tax ID isn't valid for the selected type.",
};

/** User-facing copy for a failed checkout call, chosen by `error_code`. */
export function checkoutErrorMessage(
	error: Pick<APIError<string, CheckoutErrors>, "response"> | null | undefined,
): string {
	const code = getErrorCode(error);
	return (code && COPY_BY_CODE[code]) || GENERIC_COPY;
}

const STRIPE_RELOAD_CODES = new Set([
	"payment_intent_unexpected_state",
	"setup_intent_unexpected_state",
	"resource_missing",
]);
const STRIPE_UNAVAILABLE_TYPES = new Set([
	"api_connection_error",
	"api_error",
	"rate_limit_error",
]);

/**
 * User-facing copy for an error returned by Stripe.js confirm calls. Stripe's
 * `type` and `code` are its contract; its messages are only shown for errors
 * the member can fix themselves (card, validation, failed bank check).
 */
export function stripeConfirmErrorMessage(error: {
	type: string;
	code?: string | undefined;
	message?: string | undefined;
}): string {
	const code = error.code ?? "";
	if (STRIPE_RELOAD_CODES.has(code)) return CHECKOUT_CHANGED_COPY;
	if (
		error.type === "card_error" ||
		error.type === "validation_error" ||
		code.endsWith("_authentication_failure")
	) {
		return error.message ?? GENERIC_COPY;
	}
	if (STRIPE_UNAVAILABLE_TYPES.has(error.type)) {
		return (
			COPY_BY_CODE[CHECKOUT_ERROR_CODE.PAYMENT_PROVIDER_UNAVAILABLE] ??
			GENERIC_COPY
		);
	}
	return GENERIC_COPY;
}
