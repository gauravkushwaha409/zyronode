import { useEffect, useState } from "react";
import {
	getStripe,
	PAYMENTS_UNAVAILABLE_COPY,
	PAYMENTS_UNAVAILABLE_TITLE,
} from "../../helpers/stripe";
import { useBillingNavigation } from "../../hooks/custom/use-billing-navigation";
import { usePlanChangeFlow } from "../../hooks/custom/use-plan-change-flow";
import type { CheckoutReturnSearch } from "../../types/checkout.types";
import { CheckoutActivationStatus } from "./checkout-activation-status";
import { CheckoutNotice } from "./checkout-notice";

type PaymentOutcome =
	| "loading"
	| "paid"
	| "processing"
	| "failed"
	| "not_configured"
	| "error";

/** Reads the intent Stripe added to the URL and maps it to an outcome. */
function usePaymentOutcome(search: CheckoutReturnSearch): PaymentOutcome {
	const [outcome, setOutcome] = useState<PaymentOutcome>("loading");
	const paymentSecret = search.payment_intent_client_secret;
	const setupSecret = search.setup_intent_client_secret;

	useEffect(() => {
		let cancelled = false;
		async function read() {
			const stripePromise = getStripe();
			if (!stripePromise) {
				setOutcome("not_configured");
				return;
			}
			const stripe = await stripePromise;
			if (!stripe) {
				setOutcome("error");
				return;
			}
			const status = paymentSecret
				? (await stripe.retrievePaymentIntent(paymentSecret)).paymentIntent?.status
				: setupSecret
					? (await stripe.retrieveSetupIntent(setupSecret)).setupIntent?.status
					: undefined;
			if (cancelled) return;
			if (status === "succeeded") setOutcome("paid");
			else if (status === "processing") setOutcome("processing");
			else if (status) setOutcome("failed");
			else setOutcome("error");
		}
		read().catch(() => {
			if (!cancelled) setOutcome("error");
		});
		return () => {
			cancelled = true;
		};
	}, [paymentSecret, setupSecret]);

	return outcome;
}

function PaymentReturn({ search }: { search: CheckoutReturnSearch }) {
	const outcome = usePaymentOutcome(search);
	const { goToOverview, goToChoosePlan, goToCheckout } = useBillingNavigation();
	const planId = search.plan;

	if (outcome === "loading") {
		return <CheckoutNotice tone="pending" title="Checking your payment" />;
	}
	if (outcome === "paid" || outcome === "processing") {
		return (
			<CheckoutActivationStatus
				{...(planId !== undefined ? { expectedPlanId: planId } : {})}
				processing={outcome === "processing"}
			/>
		);
	}
	if (outcome === "failed") {
		return (
			<CheckoutNotice
				tone="error"
				title="Payment failed"
				description="Your payment didn't go through and nothing was charged. Try again with the same checkout."
				actionLabel="Try again"
				onAction={() => {
					if (planId === undefined) {
						goToChoosePlan();
					} else {
						goToCheckout({
							plan: planId,
							...(search.attempt ? { attempt: search.attempt } : {}),
						});
					}
				}}
			/>
		);
	}
	return (
		<CheckoutNotice
			tone="error"
			title={
				outcome === "not_configured"
					? PAYMENTS_UNAVAILABLE_TITLE
					: "We couldn't check your payment"
			}
			description={
				outcome === "not_configured"
					? PAYMENTS_UNAVAILABLE_COPY
					: "Open Billing to see whether your plan is active."
			}
			actionLabel="Go to Billing"
			onAction={goToOverview}
		/>
	);
}

/** A bank redirect after an upgrade or switch to yearly (`plan_change=1`). */
function PlanChangeReturn({ search }: { search: CheckoutReturnSearch }) {
	const { goToOverview } = useBillingNavigation();
	const [applied, setApplied] = useState<boolean | null>(null);
	const flow = usePlanChangeFlow({
		onDone: setApplied,
		successMessage: "Your plan was updated",
	});
	const failed = search.redirect_status === "failed";
	const { confirmPlanChange } = flow;

	// biome-ignore lint/correctness/useExhaustiveDependencies: run once per visit
	useEffect(() => {
		if (!failed) confirmPlanChange();
	}, [failed]);

	if (failed) {
		return (
			<CheckoutNotice
				tone="error"
				title="Your plan was not changed"
				description="The bank's check didn't pass."
				actionLabel="Go to Billing"
				onAction={goToOverview}
			/>
		);
	}
	if (flow.error) {
		return (
			<CheckoutNotice
				tone="error"
				title={flow.error}
				actionLabel="Go to Billing"
				onAction={goToOverview}
			/>
		);
	}
	if (applied === null) {
		return <CheckoutNotice tone="pending" title="Confirming your plan change" />;
	}
	return (
		<CheckoutNotice
			tone={applied ? "success" : "neutral"}
			title={applied ? "Your plan was updated" : "No plan change is pending"}
			actionLabel="Go to Billing"
			onAction={goToOverview}
		/>
	);
}

export function CheckoutReturnContent({
	search,
}: {
	search: CheckoutReturnSearch;
}) {
	const { goToOverview } = useBillingNavigation();

	// Links from a Stripe-hosted Checkout started before this release.
	if (search.checkout === "cancelled") {
		return (
			<CheckoutNotice
				title="Checkout cancelled"
				description="Nothing was charged. You can pick a plan again any time."
				actionLabel="Back to Billing"
				onAction={goToOverview}
			/>
		);
	}
	if (search.checkout === "success") return <CheckoutActivationStatus />;

	if (search.plan_change) return <PlanChangeReturn search={search} />;
	if (search.payment_intent_client_secret || search.setup_intent_client_secret) {
		return <PaymentReturn search={search} />;
	}
	return <CheckoutActivationStatus />;
}
