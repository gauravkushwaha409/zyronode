import { describe, expect, it } from "vitest";
import { StripeService } from "./stripe.service";

describe("StripeService", () => {
	it("getClient throws when secretKey is empty", () => {
		const s = new StripeService({
			secretKey: undefined,
			webhookSecret: undefined,
		});
		expect(() => s.getClient()).toThrow("Stripe is not configured");
	});

	it("getClient returns one client per service", () => {
		const s = new StripeService({
			secretKey: "sk_test_x",
			webhookSecret: undefined,
		});
		expect(s.getClient()).toBe(s.getClient());
	});

	it("webhookSecret returns the configured secret and isConfigured reflects the key", () => {
		const s = new StripeService({
			secretKey: undefined,
			webhookSecret: "whsec_x",
		});
		expect(s.webhookSecret()).toBe("whsec_x");
		expect(s.isConfigured()).toBe(false);
	});
});
