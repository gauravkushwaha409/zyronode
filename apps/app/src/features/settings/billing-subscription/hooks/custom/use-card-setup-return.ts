import { toast } from "@package/ui";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import {
	CARD_SETUP_RETURN_PARAM,
	PAYMENT_METHOD_SETUP_INCOMPLETE_COPY,
	paymentMethodErrorCopy,
} from "../../helpers/payment-method-errors";
import { useManagePaymentDialog } from "../dialog/use-subscription-dialog";
import { useAddPaymentMethodMutation } from "../mutation/use-add-payment-method.mutation";

/** The params Stripe appends to the return URL after a redirect during card setup. */
const STRIPE_RETURN_PARAMS = [
	"setup_intent",
	"setup_intent_client_secret",
	"redirect_status",
] as const;

/**
 * Finishes an in-app card setup when the bank's check redirected the browser
 * away and back. Stripe returns to this page with `setup_intent` and
 * `redirect_status`; the card is confirmed at Stripe but not yet saved here, so
 * save it now, strip the params, and reopen the cards dialog to show the
 * result. Runs once, on the first render after the redirect.
 */
export function useCardSetupReturn() {
	const navigate = useNavigate();
	const search = useSearch({ strict: false }) as Record<string, unknown>;
	const addCard = useAddPaymentMethodMutation();
	const paymentDialog = useManagePaymentDialog();
	const handledRef = useRef(false);

	const marker = search[CARD_SETUP_RETURN_PARAM];
	const setupIntentId = search.setup_intent as string | undefined;
	const redirectStatus = search.redirect_status as string | undefined;

	useEffect(() => {
		if (handledRef.current) return;
		if (marker !== "1" || !setupIntentId) return;
		handledRef.current = true;

		const finish = () => {
			navigate({
				search: (prev: Record<string, unknown>) => {
					const next = { ...prev };
					delete next[CARD_SETUP_RETURN_PARAM];
					for (const key of STRIPE_RETURN_PARAMS) delete next[key];
					return next;
				},
				replace: true,
			} as never);
			paymentDialog.open();
		};

		if (redirectStatus !== "succeeded") {
			toast.error(PAYMENT_METHOD_SETUP_INCOMPLETE_COPY);
			finish();
			return;
		}
		addCard.mutate(
			{ setup_intent_id: setupIntentId },
			{
				onError: (error) => toast.error(paymentMethodErrorCopy(error)),
				onSettled: finish,
			},
		);
		// Runs once, driven by the params of the post-redirect render, not on every
		// render of the mutation and dialog helpers, which change identity.
	}, [
		marker,
		setupIntentId,
		redirectStatus,
		paymentDialog.open,
		navigate,
		addCard.mutate,
	]);
}
