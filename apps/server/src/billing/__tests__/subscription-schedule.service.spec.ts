import { Logger } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import { BillingOrganizationService } from "../services/billing-organization.service";
import { SubscriptionScheduleService } from "../services/subscription-schedule.service";
import {
	fakePrisma,
	fakeStripe,
	LAST_PHASE,
	plan,
	subscription,
	subscriptionSchedule,
} from "./fakes";

const PERIOD_START = 1764547200;
const PERIOD_END = 1767225600;

function build() {
	const prisma = fakePrisma();
	const stripe = fakeStripe();
	const history = { record: vi.fn(), list: vi.fn() };
	prisma.plan.findFirst.mockResolvedValue(plan({ id: "plan-pro" }));
	const service = new SubscriptionScheduleService(
		{ getClient: () => stripe } as never,
		new BillingOrganizationService(prisma as never),
		history as never,
	);
	return { service, stripe, history };
}

const starter = plan({
	id: "plan-starter",
	slug: "starter",
	serialId: 2,
	monthlyPrice: 10,
	stripeMonthlyPriceId: "price_starter_m",
});

describe("SubscriptionScheduleService", () => {
	it("schedule creates a two-phase schedule that releases", async () => {
		const { service, stripe } = build();
		stripe.subscriptionSchedules.create.mockResolvedValue({
			id: "sched_1",
			phases: [{ start_date: PERIOD_START, end_date: PERIOD_END }],
		});
		stripe.subscriptionSchedules.update.mockResolvedValue(subscriptionSchedule());

		const res = await service.schedule(
			subscription() as never,
			"downgrade",
			{ plan: starter as never, interval: "monthly", priceId: "price_starter_m" },
			"org-1",
		);

		expect(stripe.subscriptionSchedules.create).toHaveBeenCalledWith({
			from_subscription: "sub_1",
		});
		expect(stripe.subscriptionSchedules.update).toHaveBeenCalledWith("sched_1", {
			end_behavior: "release",
			metadata: {
				kind: "downgrade",
				organizationId: "org-1",
				targetPlanId: "plan-starter",
				targetInterval: "monthly",
			},
			phases: [
				{
					items: [{ price: "price_pro_m", quantity: 1 }],
					start_date: PERIOD_START,
					end_date: PERIOD_END,
				},
				{
					items: [{ price: "price_starter_m", quantity: 1 }],
					duration: { interval: "month", interval_count: 1 },
					proration_behavior: "none",
				},
			],
		});
		expect(res).toEqual({ effectiveAt: new Date(PERIOD_END * 1000) });
	});

	it("schedule keeps the copied discounts, quantity and tax rates", async () => {
		const { service, stripe } = build();
		stripe.subscriptionSchedules.create.mockResolvedValue({
			id: "sched_1",
			phases: [
				{
					start_date: PERIOD_START,
					end_date: PERIOD_END,
					discounts: [
						{ coupon: null, discount: "di_1", promotion_code: null },
						{ coupon: { id: "co_1" }, discount: null, promotion_code: null },
						{ coupon: null, discount: null, promotion_code: "promo_1" },
					],
					items: [
						{
							price: "price_pro_m",
							quantity: 3,
							tax_rates: [{ id: "txr_1" }],
						},
					],
				},
			],
		});
		stripe.subscriptionSchedules.update.mockResolvedValue(subscriptionSchedule());

		await service.schedule(
			subscription() as never,
			"downgrade",
			{ plan: starter as never, interval: "monthly", priceId: "price_starter_m" },
			"org-1",
		);

		const discounts = [
			{ discount: "di_1" },
			{ coupon: "co_1" },
			{ promotion_code: "promo_1" },
		];
		const [, params] = stripe.subscriptionSchedules.update.mock.calls[0];
		expect(params.phases).toEqual([
			{
				items: [{ price: "price_pro_m", quantity: 3, tax_rates: ["txr_1"] }],
				discounts,
				start_date: PERIOD_START,
				end_date: PERIOD_END,
			},
			{
				items: [{ price: "price_starter_m", quantity: 3 }],
				discounts,
				duration: { interval: "month", interval_count: 1 },
				proration_behavior: "none",
			},
		]);
	});

	it("schedule releases the new schedule when the phases cannot be set", async () => {
		const { service, stripe } = build();
		stripe.subscriptionSchedules.create.mockResolvedValue({
			id: "sched_1",
			phases: [{ start_date: PERIOD_START, end_date: PERIOD_END }],
		});
		stripe.subscriptionSchedules.update.mockRejectedValue(
			new Error("stripe down"),
		);

		await expect(
			service.schedule(
				subscription() as never,
				"downgrade",
				{ plan: starter as never, interval: "monthly", priceId: "price_starter_m" },
				"org-1",
			),
		).rejects.toThrow("stripe down");
		expect(stripe.subscriptionSchedules.release).toHaveBeenCalledWith("sched_1");
	});

	it("schedule rethrows the update error when the cleanup release also fails", async () => {
		const { service, stripe } = build();
		stripe.subscriptionSchedules.create.mockResolvedValue({
			id: "sched_1",
			phases: [{ start_date: PERIOD_START, end_date: PERIOD_END }],
		});
		const updateError = new Error("update failed");
		stripe.subscriptionSchedules.update.mockRejectedValue(updateError);
		stripe.subscriptionSchedules.release.mockRejectedValue(
			new Error("release failed"),
		);
		const logged = vi
			.spyOn(Logger.prototype, "error")
			.mockImplementation(() => undefined);

		try {
			await expect(
				service.schedule(
					subscription() as never,
					"downgrade",
					{
						plan: starter as never,
						interval: "monthly",
						priceId: "price_starter_m",
					},
					"org-1",
				),
			).rejects.toBe(updateError);
			expect(logged).toHaveBeenCalledWith(
				"Could not release schedule sched_1 after a failed update",
				expect.stringContaining("release failed"),
			);
		} finally {
			logged.mockRestore();
		}
	});

	it("read returns the target of an active schedule", async () => {
		const { service, stripe } = build();
		const res = await service.read(
			subscription({ schedule: subscriptionSchedule() }) as never,
		);
		expect(res).toEqual({
			kind: "downgrade",
			scheduleId: "sched_1",
			planId: "plan-starter",
			interval: "monthly",
			effectiveAt: new Date(PERIOD_END * 1000),
		});
		expect(stripe.subscriptionSchedules.retrieve).not.toHaveBeenCalled();
	});

	it("read retrieves a schedule given by id", async () => {
		const { service, stripe } = build();
		stripe.subscriptionSchedules.retrieve.mockResolvedValue(
			subscriptionSchedule({ status: "not_started" }),
		);
		const res = await service.read(
			subscription({ schedule: "sched_1" }) as never,
		);
		expect(stripe.subscriptionSchedules.retrieve).toHaveBeenCalledWith("sched_1");
		expect(res).toMatchObject({ kind: "downgrade", scheduleId: "sched_1" });
	});

	it("read ignores a released schedule", async () => {
		const { service } = build();
		const res = await service.read(
			subscription({
				schedule: subscriptionSchedule({ status: "released" }),
			}) as never,
		);
		expect(res).toBeNull();
	});

	it("read treats a schedule in its last phase as applied", async () => {
		const { service } = build();
		const res = await service.read(
			subscription({ schedule: subscriptionSchedule(LAST_PHASE) }) as never,
		);
		expect(res).toBeNull();
	});

	it("release detaches an applied schedule without a history row", async () => {
		const { service, stripe, history } = build();
		const removed = await service.release(
			subscription({ schedule: subscriptionSchedule(LAST_PHASE) }) as never,
			"org-1",
			"owner-1",
			"replaced",
		);
		expect(removed).toBeNull();
		expect(stripe.subscriptionSchedules.release).toHaveBeenCalledWith("sched_1");
		expect(history.record).not.toHaveBeenCalled();
	});

	it("schedule releases an applied schedule silently before creating", async () => {
		const { service, stripe, history } = build();
		stripe.subscriptionSchedules.create.mockResolvedValue({
			id: "sched_2",
			phases: [{ start_date: PERIOD_START, end_date: PERIOD_END }],
		});
		stripe.subscriptionSchedules.update.mockResolvedValue(subscriptionSchedule());

		await service.schedule(
			subscription({ schedule: subscriptionSchedule(LAST_PHASE) }) as never,
			"downgrade",
			{ plan: starter as never, interval: "monthly", priceId: "price_starter_m" },
			"org-1",
		);

		expect(stripe.subscriptionSchedules.release).toHaveBeenCalledWith("sched_1");
		expect(
			stripe.subscriptionSchedules.release.mock.invocationCallOrder[0],
		).toBeLessThan(
			stripe.subscriptionSchedules.create.mock.invocationCallOrder[0],
		);
		expect(history.record).not.toHaveBeenCalled();
	});

	it("detachApplied leaves pending, untagged and released schedules alone", async () => {
		const { service, stripe } = build();
		for (const schedule of [
			subscriptionSchedule(),
			subscriptionSchedule({ ...LAST_PHASE, metadata: {} }),
			subscriptionSchedule({ ...LAST_PHASE, status: "released" }),
		])
			expect(
				await service.detachApplied(subscription({ schedule }) as never),
			).toBe(false);
		expect(stripe.subscriptionSchedules.release).not.toHaveBeenCalled();
	});

	it("detachApplied retrieves a schedule given by id", async () => {
		const { service, stripe } = build();
		stripe.subscriptionSchedules.retrieve.mockResolvedValue(
			subscriptionSchedule(LAST_PHASE),
		);
		expect(
			await service.detachApplied(subscription({ schedule: "sched_1" }) as never),
		).toBe(true);
		expect(stripe.subscriptionSchedules.retrieve).toHaveBeenCalledWith("sched_1");
		expect(stripe.subscriptionSchedules.release).toHaveBeenCalledWith("sched_1");
	});

	it("read ignores a schedule this app did not tag", async () => {
		const { service } = build();
		const res = await service.read(
			subscription({ schedule: subscriptionSchedule({ metadata: {} }) }) as never,
		);
		expect(res).toBeNull();
	});

	it("read reports a Free downgrade tag before any schedule", async () => {
		const { service } = build();
		const res = await service.read(
			subscription({
				cancel_at_period_end: true,
				metadata: { downgradeToPlanId: "plan-free" },
			}) as never,
		);
		expect(res).toEqual({
			kind: "downgrade_to_free",
			planId: "plan-free",
			interval: "monthly",
			effectiveAt: new Date(PERIOD_END * 1000),
		});
	});

	it("release releases a schedule and records why", async () => {
		const { service, stripe, history } = build();
		const removed = await service.release(
			subscription({
				schedule: subscriptionSchedule({
					metadata: {
						kind: "switch_to_monthly",
						organizationId: "org-1",
						targetPlanId: "plan-pro",
						targetInterval: "monthly",
					},
				}),
			}) as never,
			"org-1",
			"owner-1",
			"replaced_by_upgrade",
		);
		expect(stripe.subscriptionSchedules.release).toHaveBeenCalledWith("sched_1");
		expect(history.record).toHaveBeenCalledWith({
			organizationId: "org-1",
			type: "cycle_switch_to_monthly_cancelled",
			actorId: "owner-1",
			from: { planId: "plan-pro", interval: "monthly" },
			to: { planId: "plan-pro", interval: "monthly" },
			metadata: { reason: "replaced_by_upgrade" },
		});
		expect(removed).toMatchObject({ kind: "switch_to_monthly" });
	});

	it("release clears a Free downgrade tag", async () => {
		const { service, stripe, history } = build();
		await service.release(
			subscription({
				cancel_at_period_end: true,
				metadata: { downgradeToPlanId: "plan-free" },
			}) as never,
			"org-1",
			"owner-1",
		);
		expect(stripe.subscriptions.update).toHaveBeenCalledWith("sub_1", {
			cancel_at_period_end: false,
			metadata: { downgradeToPlanId: "" },
		});
		expect(stripe.subscriptionSchedules.release).not.toHaveBeenCalled();
		expect(history.record).toHaveBeenCalledWith(
			expect.objectContaining({ type: "downgrade_cancelled", actorId: "owner-1" }),
		);
		expect(history.record.mock.calls[0][0]).not.toHaveProperty("metadata");
	});

	it("release does nothing when nothing is scheduled", async () => {
		const { service, stripe, history } = build();
		const removed = await service.release(
			subscription() as never,
			"org-1",
			"owner-1",
		);
		expect(removed).toBeNull();
		expect(stripe.subscriptionSchedules.release).not.toHaveBeenCalled();
		expect(stripe.subscriptions.update).not.toHaveBeenCalled();
		expect(history.record).not.toHaveBeenCalled();
	});
});
