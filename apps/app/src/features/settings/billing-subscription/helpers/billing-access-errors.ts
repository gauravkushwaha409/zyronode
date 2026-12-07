import { billingAccessErrorCodeSchema } from "../schemas/billing-access.schema";
import type { BillingAccessErrorCode } from "../types/billing-access.types";

export const BILLING_MANAGE_REQUIRED_COPY =
	"You don't have permission to change billing.";
export const BILLING_ACCESS_REMOVED_COPY =
	"Your billing access was removed. Refresh the page.";

export const BILLING_ACCESS_ERROR_CODE = {
	VIEW_REQUIRED: "billing_view_required",
	MANAGE_REQUIRED: "billing_manage_required",
	ACCESS_REMOVED: "billing_access_removed",
} as const satisfies Record<string, BillingAccessErrorCode>;

/** The billing access guard's code on this value, or null. */
export function billingAccessErrorCode(
	code: string | null | undefined,
): BillingAccessErrorCode | null {
	const parsed = billingAccessErrorCodeSchema.safeParse(code);
	return parsed.success ? parsed.data : null;
}

/** Any API error in the standard envelope, whatever its `errors` shape. */
interface ErrorWithEnvelope {
	response?:
		| { data?: { error?: string; error_code?: string | null } }
		| undefined;
}

/** `error_code` of an API error in the standard envelope, if any. */
export function errorCodeOf(error: ErrorWithEnvelope | null | undefined) {
	return error?.response?.data?.error_code;
}

/**
 * Toast copy for a failed billing change. Null when the billing access guard
 * refused it: `useBillingAccessRefusals` shows that copy once, by code, and
 * moves the member on. Other failures keep the server's line or `fallback`.
 */
export function billingMutationErrorCopy(
	error: ErrorWithEnvelope | null | undefined,
	fallback: string,
): string | null {
	if (billingAccessErrorCode(errorCodeOf(error))) return null;
	return error?.response?.data?.error ?? fallback;
}

/**
 * 409 on `POST /billing/access/requests`: the caller already holds View
 * billing (their access changed after the lock page loaded).
 */
export const BILLING_ACCESS_ALREADY_HELD_CODE = "billing_access_already_held";

/** Placeholder until Product supplies copy (Assumed — confirm). */
export const BILLING_ACCESS_ALREADY_HELD_COPY =
	"You already have access to Billing.";
