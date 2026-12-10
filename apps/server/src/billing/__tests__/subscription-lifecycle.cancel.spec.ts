import { describe, expect, it, vi } from "vitest";
import { BillingOrganizationService } from "../services/billing-organization.service";
import { SubscriptionLifecycleService } from "../services/subscription-lifecycle.service";
import { SubscriptionScheduleService } from "../services/subscription-schedule.service";
import {
	fakePrisma,
	fakeStripe,
	LAST_PHASE,
	plan,
	subscription,
	subscriptionSchedule,
} from "./fakes";

async function build(
	opts: { role?: string; stripeSubscriptionId?: string | null } = {},
) {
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
			opts.stripeSubscriptionId === undefined
				? "sub_1"
				: opts.stripeSubscriptionId,
		plan: { id: "plan-pro", slug: "pro", serialId: 2 },
	});
	prisma.plan.findFirst.mockResolvedValue(plan());
	const organizations = new BillingOrganizationService(prisma as never);
	const stripeService = { getClient: () => stripe };
	const service = new SubscriptionLifecycleService(
		organizations,
		stripeService as never,
		history as never,
		new SubscriptionScheduleService(
			stripeService as never,
			organizations,
			history as never,
		),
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

	it("cancel releases a scheduled downgrade first", async () => {
		const { service, stripe, history } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(
			subscription({ schedule: subscriptionSchedule() }),
		);
		stripe.subscriptions.update.mockResolvedValue(subscription());
		await service.cancel("owner-1", undefined, { reasons: [] });
		expect(stripe.subscriptionSchedules.release).toHaveBeenCalledWith("sched_1");
		expect(
			stripe.subscriptionSchedules.release.mock.invocationCallOrder[0],
		).toBeLessThan(stripe.subscriptions.update.mock.invocationCallOrder[0]);
		expect(stripe.subscriptions.update).toHaveBeenCalledWith("sub_1", {
			cancel_at_period_end: true,
			metadata: { downgradeToPlanId: "" },
		});
		expect(history.record.mock.calls.map(([row]) => row.type)).toEqual([
			"downgrade_cancelled",
			"cancellation_scheduled",
		]);
		expect(history.record.mock.calls[0][0].metadata).toEqual({
			reason: "replaced",
		});
	});

	it("cancel during the last phase detaches the applied schedule silently", async () => {
		const { service, stripe, history } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(
			subscription({ schedule: subscriptionSchedule(LAST_PHASE) }),
		);
		stripe.subscriptions.update.mockResolvedValue(subscription());
		await service.cancel("owner-1", undefined, { reasons: [] });
		expect(stripe.subscriptionSchedules.release).toHaveBeenCalledTimes(1);
		expect(stripe.subscriptionSchedules.release).toHaveBeenCalledWith("sched_1");
		expect(
			stripe.subscriptionSchedules.release.mock.invocationCallOrder[0],
		).toBeLessThan(stripe.subscriptions.update.mock.invocationCallOrder[0]);
		expect(history.record.mock.calls.map(([row]) => row.type)).toEqual([
			"cancellation_scheduled",
		]);
	});

	it("cancel leaves an existing cancellation alone", async () => {
		const { service, stripe, history } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(
			subscription({ cancel_at_period_end: true }),
		);
		const res = await service.cancel("owner-1", undefined, {
			reasons: ["unsatisfied"],
		});
		expect(stripe.subscriptions.update).not.toHaveBeenCalled();
		expect(history.record).not.toHaveBeenCalled();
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

	it.each([
		"canceled",
		"incomplete_expired",
	])("cancel and resume refuse a subscription that is %s", async (status) => {
		const { service, stripe, history } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(
			subscription({ status, cancel_at_period_end: true }),
		);
		for (const call of [
			() => service.cancel("owner-1", undefined, { reasons: [] }),
			() => service.resume("owner-1", undefined),
		])
			await expect(call()).rejects.toMatchObject({
				status: 400,
				response: { error_code: "subscription_not_found" },
			});
		expect(stripe.subscriptions.update).not.toHaveBeenCalled();
		expect(history.record).not.toHaveBeenCalled();
	});

	it("write routes refuse a member", async () => {
		const { service, stripe } = await build({ role: "member-role" });
		await expect(
			service.cancel("u", undefined, { reasons: [] }),
		).rejects.toMatchObject({
			response: { error_code: "BILLING_MANAGE_REQUIRED" },
		});
		await expect(service.resume("u", undefined)).rejects.toMatchObject({
			response: { error_code: "BILLING_MANAGE_REQUIRED" },
		});
		expect(stripe.subscriptions.update).not.toHaveBeenCalled();
	});

	it("write routes refuse a workspace without a subscription", async () => {
		const { service } = await build({ stripeSubscriptionId: null });
		await expect(
			service.cancel("u", undefined, { reasons: [] }),
		).rejects.toMatchObject({
			response: { error_code: "subscription_not_found" },
		});
		await expect(service.resume("u", undefined)).rejects.toMatchObject({
			response: { error_code: "subscription_not_found" },
		});
	});
});
