import { MAX_SAVED_CARDS } from "../../helpers/payment-method-errors";
import { useBillingNavigation } from "../../hooks/custom/use-billing-navigation";
import {
	type CheckoutActivationState,
	useCheckoutActivation,
} from "../../hooks/custom/use-checkout-activation";
import { useLatestCheckoutResult } from "../../hooks/query/use-latest-checkout-result.query";
import { CheckoutNotice } from "./checkout-notice";

export const CARD_NOT_SAVED_COPY = `Your plan is now active. We didn't save the card you paid with because your workspace already has ${MAX_SAVED_CARDS} cards. Remove one under Payment Methods to add it.`;

export const PAYMENT_RECEIVED_COPY =
	"Payment received. Your plan will appear within a few minutes.";

/**
 * Waits for the plan to activate after a successful or processing payment,
 * then shows the confirmation (or the "payment received" fallback when the
 * polling window runs out).
 */
export function CheckoutActivationStatus({
	expectedPlanId,
	processing = false,
}: {
	expectedPlanId?: string;
	/** The payment is still processing at the bank. */
	processing?: boolean;
}) {
	const { goToOverview } = useBillingNavigation();
	const state: CheckoutActivationState = useCheckoutActivation({
		enabled: true,
		...(expectedPlanId !== undefined ? { expectedPlanId } : {}),
	});

	// The card is saved by the same event that activates the plan, so by the
	// time the plan is confirmed the outcome is already recorded.
	const { data: latestResult, isFetching: isReadingResult } =
		useLatestCheckoutResult({ enabled: state === "confirmed" });
	// Only the fresh read counts: the cache may still hold the result of an
	// earlier checkout while the read for this one is in flight.
	const cardNotSaved =
		!isReadingResult &&
		latestResult?.data?.data?.card_save_outcome === "limit_reached";

	if (state === "confirmed") {
		return (
			<CheckoutNotice
				tone="success"
				title="Subscription confirmed"
				description={
					cardNotSaved ? CARD_NOT_SAVED_COPY : "Your plan is now active."
				}
				actionLabel="Go to Billing"
				onAction={goToOverview}
			/>
		);
	}

	if (state === "timed_out") {
		return (
			<CheckoutNotice
				tone="success"
				title={PAYMENT_RECEIVED_COPY}
				actionLabel="Go to Billing"
				onAction={goToOverview}
			/>
		);
	}

	return (
		<CheckoutNotice
			tone="pending"
			title={processing ? "Processing" : "Confirming your subscription"}
			description="This usually takes a few seconds while we confirm your payment. Don't close this page."
		/>
	);
}
