import { useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { PAYMENT_METHOD_SETUP_SEARCH_PARAMS } from "../../constants/payment-method-setup.constants";
import { useManagePaymentDialog } from "../dialog/use-subscription-dialog";
import { useConfirmBackupPaymentMethodSetupMutation } from "../mutation/use-confirm-backup-payment-method-setup.mutation";
import { useConfirmPaymentMethodSetupMutation } from "../mutation/use-confirm-payment-method-setup.mutation";

/**
 * Stripe redirects the browser back to this app after a hosted card-setup
 * session (see `buildPaymentMethodSetupRedirectUrls`), landing on this page
 * with `pm_setup`/`session_id` search params instead of a SPA navigation.
 * Reads those params once on mount, confirms the setup against the right
 * endpoint (main vs. backup), then strips the params and reopens the
 * payment methods dialog so the result is visible.
 */
export function usePaymentMethodSetupRedirect() {
	const navigate = useNavigate();
	const search = useSearch({ strict: false }) as Record<string, unknown>;
	const paymentDialog = useManagePaymentDialog();
	const confirmMain = useConfirmPaymentMethodSetupMutation();
	const confirmBackup = useConfirmBackupPaymentMethodSetupMutation();
	const handledRef = useRef(false);

	const kind = search[PAYMENT_METHOD_SETUP_SEARCH_PARAMS.KIND] as
		| string
		| undefined;
	const sessionId = search[PAYMENT_METHOD_SETUP_SEARCH_PARAMS.SESSION_ID] as
		| string
		| undefined;

	useEffect(() => {
		if (handledRef.current) return;
		if (!sessionId || (kind !== "main" && kind !== "backup")) return;
		handledRef.current = true;

		const mutation = kind === "main" ? confirmMain : confirmBackup;
		mutation.mutate(
			{ checkout_session_id: sessionId },
			{
				onSettled: () => {
					navigate({
						search: (prev: Record<string, unknown>) => {
							const next = { ...prev };
							delete next[PAYMENT_METHOD_SETUP_SEARCH_PARAMS.KIND];
							delete next[PAYMENT_METHOD_SETUP_SEARCH_PARAMS.SESSION_ID];
							return next;
						},
						replace: true,
					} as never);
					paymentDialog.open();
				},
			},
		);
		// Runs once, driven by the search params present on the initial
		// (post-redirect) render -- not on every render of the mutation
		// hooks/dialog helpers, which change identity each render.
	}, [
		kind,
		sessionId,
		paymentDialog.open,
		navigate,
		confirmMain,
		confirmBackup,
	]);
}
