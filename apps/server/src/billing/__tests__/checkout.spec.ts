import { describe, expect, it } from "vitest";
import { build } from "./lifecycle-harness";

async function buildWith(org: {
	stripeSubscriptionId: string | null;
	subscriptionStatus: string | null;
}) {
	const harness = await build();
	const current = await harness.prisma.organization.findUnique();
	harness.prisma.organization.findUnique.mockResolvedValue({
		...current,
		name: "Acme",
		stripeCustomerId: "cus_1",
		...org,
	});
	harness.stripe.checkout.sessions.create.mockResolvedValue({
		url: "https://checkout.stripe.test/s",
	});
	return harness;
}

describe("checkout", () => {
	it.each([
		"active",
		"trialing",
	])("refuses a workspace that holds a %s subscription", async (subscriptionStatus) => {
		const { billing, stripe } = await buildWith({
			stripeSubscriptionId: "sub_1",
			subscriptionStatus,
		});
		await expect(
			billing.createCheckoutSession("org-1", "owner-1", "plan-pro", "month"),
		).rejects.toMatchObject({
			status: 409,
			response: { error_code: "subscription_already_active" },
		});
		expect(stripe.customers.create).not.toHaveBeenCalled();
		expect(stripe.checkout.sessions.create).not.toHaveBeenCalled();
	});

	it.each([
		{ stripeSubscriptionId: null, subscriptionStatus: null },
		{ stripeSubscriptionId: "sub_1", subscriptionStatus: "past_due" },
		{ stripeSubscriptionId: "sub_1", subscriptionStatus: "cancelled" },
	])("allows a workspace with %o", async (org) => {
		const { billing, stripe } = await buildWith(org);
		const res = await billing.createCheckoutSession(
			"org-1",
			"owner-1",
			"plan-pro",
			"month",
		);
		expect(stripe.checkout.sessions.create).toHaveBeenCalledWith(
			expect.objectContaining({
				customer: "cus_1",
				line_items: [{ price: "price_pro_m", quantity: 1 }],
			}),
		);
		expect(res).toEqual({
			message: "Checkout session created",
			data: { url: "https://checkout.stripe.test/s" },
		});
	});
});
