import type { Stripe } from "@stripe/stripe-js";
import { loadStripe } from "@stripe/stripe-js/pure";
import { ENV } from "@/config/env";

let stripePromise: Promise<Stripe | null> | null = null;
let missingKeyReported = false;

/**
 * What a user sees when Stripe can't load. The technical cause (a missing
 * publishable key, Stripe.js failing to load) goes to the console for
 * developers, never on screen (CI-541).
 */
export const PAYMENTS_UNAVAILABLE_TITLE =
	"Payments are temporarily unavailable";
export const PAYMENTS_UNAVAILABLE_COPY =
	"Please try again later or contact support.";

/** The publishable key is public by design; `undefined` means it is unset. */
export function getStripePublishableKey(): string | null {
	const key = ENV.STRIPE_PUBLISHABLE_KEY;
	return typeof key === "string" && key.trim() !== "" ? key.trim() : null;
}

/**
 * Loads Stripe.js once, only when billing needs it (the `pure` entry does
 * not inject the script on import). Returns `null` -- never throws -- when
 * the publishable key is missing so callers can show a configuration error
 * instead of crashing.
 */
export function getStripe(): Promise<Stripe | null> | null {
	const key = getStripePublishableKey();
	if (!key) {
		if (!missingKeyReported) {
			missingKeyReported = true;
			console.error(
				"[billing] VITE_STRIPE_PUBLISHABLE_KEY is not set for this build, so Stripe Elements cannot load.",
			);
		}
		return null;
	}
	if (!stripePromise) {
		stripePromise = loadStripe(key).catch((error: unknown) => {
			console.error("[billing] Stripe.js failed to load", error);
			stripePromise = null;
			return null;
		});
	}
	return stripePromise;
}
