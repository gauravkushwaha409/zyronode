export const PAYMENT_METHOD_SETUP_SEARCH_PARAMS = {
	KIND: "pm_setup",
	SESSION_ID: "session_id",
} as const;

export type PaymentMethodSetupKind = "main" | "backup";

/**
 * Builds the success/cancel redirect urls passed to
 * `POST /billing/payment-methods/setup`. The backend requires both urls to
 * point back at this app's own origin (open-redirect protection), and
 * Stripe substitutes the literal `{CHECKOUT_SESSION_ID}` token in
 * `success_url` with the completed session id -- so it must stay
 * unencoded, not passed through `URLSearchParams`.
 */
export function buildPaymentMethodSetupRedirectUrls(
	kind: PaymentMethodSetupKind,
) {
	const basePath = `${window.location.origin}${window.location.pathname}`;
	const currentParams = new URLSearchParams(window.location.search);
	currentParams.delete(PAYMENT_METHOD_SETUP_SEARCH_PARAMS.KIND);
	currentParams.delete(PAYMENT_METHOD_SETUP_SEARCH_PARAMS.SESSION_ID);
	const preserved = currentParams.toString();
	const preservedPrefix = preserved ? `${preserved}&` : "";

	return {
		success_url: `${basePath}?${preservedPrefix}${PAYMENT_METHOD_SETUP_SEARCH_PARAMS.KIND}=${kind}&${PAYMENT_METHOD_SETUP_SEARCH_PARAMS.SESSION_ID}={CHECKOUT_SESSION_ID}`,
		cancel_url: preserved ? `${basePath}?${preserved}` : basePath,
	};
}
