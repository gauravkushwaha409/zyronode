import { describe, expect, it, vi } from "vitest";
import { BillingOrganizationService } from "../billing-organization.service";
import { SubscriptionLifecycleService } from "../subscription-lifecycle.service";
import { fakePrisma, fakeStripe, subscription } from "./fakes";


async function build(opts: { role?: string; stripeSubscriptionId?: string | null } = {}) {
	const { SYSTEM_ROLE_IDS } = await import("../../role/role.constants");
	const prisma = fakePrisma();
	const stripe = fakeStripe();
	const history = { record: vi.fn(), list: vi.fn() };
	prisma.user.findUnique.mockResolvedValue({ lastOrgId: "org-1" });
	prisma.organizationMember.findUnique.mockResolvedValue({
		roleId: opts.role ?? SYSTEM_ROLE_IDS.OWNER,
	});
	prisma.organization.findUnique.mockResolvedValue({
		id: "org-1",
		stripeSubscriptionId:
			opts.stripeSubscriptionId === undefined ? "sub_1" : opts.stripeSubscriptionId,
		plan: { id: "plan-pro", slug: "pro", serialId: 2 },
	});
	const service = new SubscriptionLifecycleService(
		new BillingOrganizationService(prisma as never),
		{ getClient: () => stripe } as never,
		history as never,
	);
	return { service, stripe, history };
}

describe("SubscriptionLifecycleService cancel/resume", () => {
	it("cancel sets cancel_at_period_end and records reasons", async () => {
		const { service, stripe, history } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(subscription());
		stripe.subscriptions.update.mockResolvedValue(subscription());
		const res = await service.cancel("owner-1", undefined, {
			reasons: ["unsatisfied"],
			other_text: "x",
		});
		expect(stripe.subscriptions.update).toHaveBeenCalledWith("sub_1", {
			cancel_at_period_end: true,
			metadata: { downgradeToPlanId: "" },
		});
		expect(history.record).toHaveBeenCalledWith(
			expect.objectContaining({
				organizationId: "org-1",
				type: "cancellation_scheduled",
				metadata: { reasons: ["unsatisfied"], other_text: "x" },
				actorId: "owner-1",
			}),
		);
		expect(res).toEqual({
			subscription_uuid: "sub_1",
			cancel_at_period_end: true,
			current_period_end: new Date(1767225600000).toISOString(),
		});
	});

	it("resume clears the cancellation", async () => {
		const { service, stripe, history } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(
			subscription({ cancel_at_period_end: true }),
		);
		stripe.subscriptions.update.mockResolvedValue(subscription());
		const res = await service.resume("owner-1", undefined);
		expect(stripe.subscriptions.update).toHaveBeenCalledWith("sub_1", {
			cancel_at_period_end: false,
		});
		expect(history.record).toHaveBeenCalledWith(
			expect.objectContaining({ type: "resumed", actorId: "owner-1" }),
		);
		expect(res).toEqual({
			subscription_uuid: "sub_1",
			cancel_at_period_end: false,
			auto_renew: true,
		});
	});

	it("resume refuses when nothing is cancelling", async () => {
		const { service, stripe } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(subscription());
		await expect(service.resume("owner-1", undefined)).rejects.toMatchObject({
			response: { error_code: "no_cancellation_scheduled" },
		});
		expect(stripe.subscriptions.update).not.toHaveBeenCalled();
	});

	it("resume refuses when a downgrade is tagged", async () => {
		const { service, stripe } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(
			subscription({
				cancel_at_period_end: true,
				metadata: { downgradeToPlanId: "plan-free" },
			}),
		);
		await expect(service.resume("owner-1", undefined)).rejects.toMatchObject({
			response: { error_code: "no_cancellation_scheduled" },
		});
	});

	it("write routes refuse a member", async () => {
		const { service, stripe } = await build({ role: "member-role" });
		await expect(
			service.cancel("u", undefined, { reasons: [] }),
		).rejects.toMatchObject({ response: { error_code: "BILLING_MANAGE_REQUIRED" } });
		await expect(service.resume("u", undefined)).rejects.toMatchObject({
			response: { error_code: "BILLING_MANAGE_REQUIRED" },
		});
		expect(stripe.subscriptions.update).not.toHaveBeenCalled();
	});

	it("write routes refuse a workspace without a subscription", async () => {
		const { service } = await build({ stripeSubscriptionId: null });
		await expect(
			service.cancel("u", undefined, { reasons: [] }),
		).rejects.toMatchObject({ response: { error_code: "subscription_not_found" } });
		await expect(service.resume("u", undefined)).rejects.toMatchObject({
			response: { error_code: "subscription_not_found" },
		});
	});
});
