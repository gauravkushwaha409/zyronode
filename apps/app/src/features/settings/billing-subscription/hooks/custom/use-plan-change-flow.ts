import { useInvalidates } from "@package/query";
import { toast } from "@package/ui";
import { useRef, useState } from "react";
import { CONFIG } from "@/config";
import {
	CHECKOUT_ERROR_CODE,
	checkoutErrorMessage,
	getErrorCode,
	stripeConfirmErrorMessage,
} from "../../helpers/checkout-errors";
import { getStripe } from "../../helpers/stripe";
import type {
	CompletePendingPlanChangeMutation,
	PlanChangeResult,
} from "../../types/subscription.types";
import { useCompletePendingPlanChangeMutation } from "../mutation/use-complete-pending-plan-change.mutation";
import {
	ACTIVATION_MAX_POLLS,
	ACTIVATION_POLL_INTERVAL_MS,
} from "./use-checkout-activation";

const STILL_WAITING_COPY =
	"We're still waiting for the bank. Your plan will change as soon as the payment goes through.";
const NOT_CONFIGURED_COPY =
	"Payments aren't configured, so the bank's check can't open. Contact support.";

const wait = (ms: number) =>
	new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/**
 * Finishes an upgrade or a switch to yearly after the API answered:
 * `applied` is done; `requires_action` opens the bank's check inside the
 * dialog with Stripe.js `handleNextAction`, then calls complete. The plan
 * only changes server-side after the payment succeeds, so failing or
 * abandoning the check leaves it unchanged.
 */
export function usePlanChangeFlow({
	onDone,
	successMessage,
}: {
	/** `applied` is false when the server had nothing left to apply. */
	onDone: (applied: boolean) => void;
	successMessage: string;
}) {
	const { invalidateMany } = useInvalidates();
	const completeMutation = useCompletePendingPlanChangeMutation();
	const [isAuthenticating, setIsAuthenticating] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const running = useRef(false);

	function refetchBilling() {
		return invalidateMany([
			CONFIG.QUERY_KEY.BILLING.CURRENT_SUBSCRIPTION,
			CONFIG.QUERY_KEY.BILLING.USAGE,
			CONFIG.QUERY_KEY.BILLING.UPCOMING_INVOICE,
			CONFIG.QUERY_KEY.BILLING.INVOICES.INVALIDATE,
			CONFIG.QUERY_KEY.BILLING.WORKSPACE_PLANS,
		]);
	}

	function finish(message?: string) {
		if (message) toast.success(message);
		onDone(true);
	}

	/** Calls complete until the payment is no longer pending. */
	async function completeUntilSettled() {
		for (let poll = 0; poll < ACTIVATION_MAX_POLLS; poll++) {
			try {
				await completeMutation.mutateAsync();
				finish(successMessage);
				return;
			} catch (completeError) {
				const apiError =
					completeError as CompletePendingPlanChangeMutation.ErrorResponseType;
				const code = getErrorCode(apiError);
				if (code === CHECKOUT_ERROR_CODE.PLAN_CHANGE_NOT_PENDING) {
					// Nothing left to wait for (already applied, or dropped): close
					// and show whatever the server now says.
					await refetchBilling();
					onDone(false);
					return;
				}
				if (code !== CHECKOUT_ERROR_CODE.PLAN_CHANGE_PAYMENT_PENDING) {
					setError(checkoutErrorMessage(apiError));
					return;
				}
				await wait(ACTIVATION_POLL_INTERVAL_MS);
			}
		}
		setError(STILL_WAITING_COPY);
	}

	/** Completes the pending change (also used when a bank redirect returns). */
	async function confirmPlanChange() {
		if (running.current) return;
		running.current = true;
		setError(null);
		setIsAuthenticating(true);
		try {
			await completeUntilSettled();
		} finally {
			running.current = false;
			setIsAuthenticating(false);
		}
	}

	async function handleResult(result: PlanChangeResult | null | undefined) {
		if (running.current || !result) return;
		if (result.status === "applied") {
			finish(successMessage);
			return;
		}
		running.current = true;
		setError(null);
		setIsAuthenticating(true);
		try {
			const stripePromise = getStripe();
			const stripe = stripePromise ? await stripePromise : null;
			if (!stripe || !result.client_secret) {
				setError(NOT_CONFIGURED_COPY);
				return;
			}
			const { error: stripeError } = await stripe.handleNextAction({
				clientSecret: result.client_secret,
			});
			if (stripeError) {
				// Failed or abandoned: the plan is unchanged.
				setError(stripeConfirmErrorMessage(stripeError));
				return;
			}
			await completeUntilSettled();
		} finally {
			running.current = false;
			setIsAuthenticating(false);
		}
	}

	return {
		handleResult,
		confirmPlanChange,
		/** The bank's check or the completion call is still in flight. */
		isBusy: isAuthenticating,
		error,
		setError,
	};
}
