import type {
	InvoiceDeclineReason,
	PayInvoiceErrors,
} from "../types/billing-history.types";
import { billingAccessErrorCode } from "./billing-access-errors";

/** Stable `error_code` values of `POST /invoices/{uuid}/pay`. */
export const PAY_INVOICE_ERROR_CODE = {
	NOT_PAYABLE: "invoice_not_payable",
	DECLINED: "invoice_payment_declined",
	PROVIDER: "billing_provider_error",
} as const;

const DECLINE_COPY: Record<InvoiceDeclineReason, string> = {
	card_expired: "Your card has expired. Update your card and try again.",
	insufficient_funds:
		"Your card has insufficient funds. Use another card or try again later.",
	authentication_required:
		"Your bank needs you to confirm this payment. Pay it through Stripe Checkout or update your card.",
	card_declined: "Your card was declined. Update your card and try again.",
};

export type PayInvoiceFailure =
	/** The card was declined: show why and offer Update card. */
	| { kind: "declined"; message: string }
	/** Anything else: a toast, or nothing when the billing guard refused it. */
	| { kind: "other"; message: string | null };

/**
 * What a failed retry means for the member, by status / `error_code` only
 * (messages are not a contract).
 */
export function payInvoiceFailure(
	error:
		| {
				response?:
					| {
							status?: number | undefined;
							data?:
								| {
										error_code?: string | null;
										errors?: PayInvoiceErrors | null;
								  }
								| undefined;
					  }
					| undefined;
		  }
		| null
		| undefined,
): PayInvoiceFailure {
	const status = error?.response?.status;
	const errors = error?.response?.data?.errors;
	const code = error?.response?.data?.error_code;
	if (billingAccessErrorCode(code)) return { kind: "other", message: null };
	if (code === PAY_INVOICE_ERROR_CODE.DECLINED || status === 402) {
		return {
			kind: "declined",
			message: errors?.reason
				? DECLINE_COPY[errors.reason]
				: DECLINE_COPY.card_declined,
		};
	}
	if (code === PAY_INVOICE_ERROR_CODE.NOT_PAYABLE || status === 409) {
		return {
			kind: "other",
			message:
				"This invoice can't be paid right now. It may already be paid, or a payment is still processing.",
		};
	}
	if (status === 404) {
		return { kind: "other", message: "This invoice no longer exists." };
	}
	if (code === PAY_INVOICE_ERROR_CODE.PROVIDER || status === 503) {
		return {
			kind: "other",
			message:
				"Couldn't reach the payment provider. Nothing was charged. Try again in a minute.",
		};
	}
	return {
		kind: "other",
		message: "Couldn't retry the payment. Try again in a minute.",
	};
}
