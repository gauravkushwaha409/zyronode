import { useInvalidates } from "@package/query";
import { useEffect, useRef, useState } from "react";
import { CONFIG } from "@/config";
import { useCurrentSubscription } from "../query/use-current-subscription.query";

export const ACTIVATION_POLL_INTERVAL_MS = 3000;
export const ACTIVATION_MAX_POLLS = 20;

export type CheckoutActivationState = "waiting" | "confirmed" | "timed_out";

/**
 * Polls the current subscription (3 s x 20) until it is active -- on
 * `expectedPlanId` when known -- then reports `confirmed`. When the window
 * runs out it reports `timed_out` so the page can say the payment was
 * received and the plan will appear shortly.
 */
export function useCheckoutActivation({
	enabled,
	expectedPlanId,
}: {
	enabled: boolean;
	expectedPlanId?: string;
}): CheckoutActivationState {
	const { invalidateMany } = useInvalidates();
	const [timedOut, setTimedOut] = useState(false);
	const invalidated = useRef(false);

	const { data } = useCurrentSubscription({
		enabled,
		refetchInterval: enabled && !timedOut ? ACTIVATION_POLL_INTERVAL_MS : false,
	});
	const subscription = data?.data?.data ?? null;

	const confirmed =
		enabled &&
		subscription !== null &&
		subscription.status === "active" &&
		subscription.current_period_end !== null &&
		(expectedPlanId === undefined || subscription.plan_id === expectedPlanId);

	useEffect(() => {
		if (!enabled || confirmed) return;
		const timer = window.setTimeout(
			() => setTimedOut(true),
			ACTIVATION_POLL_INTERVAL_MS * ACTIVATION_MAX_POLLS,
		);
		return () => window.clearTimeout(timer);
	}, [enabled, confirmed]);

	// Refresh everything that depends on the new plan once it lands.
	useEffect(() => {
		if (!enabled) return;
		if (confirmed && !invalidated.current) {
			invalidated.current = true;
			invalidateMany([
				CONFIG.QUERY_KEY.BILLING.CURRENT_SUBSCRIPTION,
				CONFIG.QUERY_KEY.BILLING.USAGE,
				CONFIG.QUERY_KEY.BILLING.UPCOMING_INVOICE,
				CONFIG.QUERY_KEY.BILLING.CURRENT_CHECKOUT_ATTEMPT,
				CONFIG.QUERY_KEY.BILLING.INVOICES.INVALIDATE,
				CONFIG.QUERY_KEY.BILLING.WORKSPACE_PLANS,
			]);
		}
	}, [enabled, confirmed, invalidateMany]);

	if (confirmed) return "confirmed";
	return timedOut ? "timed_out" : "waiting";
}
