import { errorCodeOf } from "./billing-access-errors";

/** `error_code` values the card endpoints answer with. Branch on these, never on the message. */
export const PAYMENT_METHOD_ERROR_CODE = {
	LIMIT_REACHED: "payment_method_limit_reached",
	SETUP_NOT_COMPLETE: "payment_method_setup_not_complete",
	LAST_CARD: "payment_method_last_card",
} as const;

/** The most cards a workspace can save: 1 main and 2 backups (the server enforces it). */
export const MAX_SAVED_CARDS = 3;

export const PAYMENT_METHOD_LIMIT_COPY = `Your workspace already has ${MAX_SAVED_CARDS} cards. Remove one to add another.`;
export const PAYMENT_METHOD_SETUP_INCOMPLETE_COPY =
	"We couldn't confirm that card with your bank. Check the details or try another card.";
/** Shown on the disabled Remove button and when the server refuses the last card. */
export const PAYMENT_METHOD_LAST_CARD_COPY =
	"You can't remove your only card. Add a replacement first.";
export const PAYMENT_METHOD_ALREADY_SAVED_COPY =
	"That card is already saved on your workspace.";
export const PAYMENT_METHOD_GENERIC_COPY =
	"We couldn't save the card. Try again in a minute.";

const COPY_BY_CODE: Record<string, string> = {
	[PAYMENT_METHOD_ERROR_CODE.LIMIT_REACHED]: PAYMENT_METHOD_LIMIT_COPY,
	[PAYMENT_METHOD_ERROR_CODE.SETUP_NOT_COMPLETE]:
		PAYMENT_METHOD_SETUP_INCOMPLETE_COPY,
	[PAYMENT_METHOD_ERROR_CODE.LAST_CARD]: PAYMENT_METHOD_LAST_CARD_COPY,
};

/** Query param that marks the return from a redirect during card setup. */
export const CARD_SETUP_RETURN_PARAM = "pm_card_setup";

/**
 * What the member sees when Stripe could not confirm the card in the browser:
 * the card's own message for a declined or invalid card, and a plain line for
 * anything else (never checkout wording: nothing was paid).
 */
export function setupConfirmErrorMessage(error: {
	type: string;
	code?: string | undefined;
	message?: string | undefined;
}): string {
	const code = error.code ?? "";
	if (
		error.type === "card_error" ||
		error.type === "validation_error" ||
		code.endsWith("_authentication_failure")
	) {
		return error.message ?? PAYMENT_METHOD_SETUP_INCOMPLETE_COPY;
	}
	return PAYMENT_METHOD_SETUP_INCOMPLETE_COPY;
}

/** Copy for a refused card save, or the generic line for any other failure. */
export function paymentMethodErrorCopy(
	error: Parameters<typeof errorCodeOf>[0],
): string {
	const code = errorCodeOf(error);
	return (code && COPY_BY_CODE[code]) || PAYMENT_METHOD_GENERIC_COPY;
}
