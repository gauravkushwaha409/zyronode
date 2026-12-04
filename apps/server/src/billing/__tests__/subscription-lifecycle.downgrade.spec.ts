import { describe, expect, it, vi } from "vitest";
import { BillingOrganizationService } from "../billing-organization.service";
import { BillingService } from "../billing.service";
import { SubscriptionLifecycleService } from "../subscription-lifecycle.service";
import { SubscriptionScheduleService } from "../subscription-schedule.service";
import {
	fakePrisma,
	fakeStripe,
	plan,
	subscription,
	subscriptionSchedule,
} from "./fakes";

const PERIOD_START = 1764547200;
const PERIOD_END = 1767225600;

/* Variant ids: free 1, starter 3/4, pro 5/6, business 7/8, enterprise 9. */
const PLANS = [
	plan({
		id: "plan-free",
		slug: "free",
		serialId: 1,
		monthlyPrice: 0,
		annualPrice: 0,
		stripeMonthlyPriceId: null,
		stripeAnnualPriceId: null,
		maxMembers: 1,
	}),
	plan({
		id: "plan-starter",
		slug: "starter",
		serialId: 2,
		monthlyPrice: 10,
		annualPrice: 100,
		stripeMonthlyPriceId: "price_starter_m",
		stripeAnnualPriceId: "price_starter_y",
		maxMembers: 5,
	}),
	plan({ id: "plan-pro", slug: "pro", serialId: 3, maxMembers: null }),
	plan({
		id: "plan-business",
		slug: "business",
		serialId: 4,
		monthlyPrice: 50,
		annualPrice: 500,
		stripeMonthlyPriceId: "price_business_m",
		stripeAnnualPriceId: "price_business_y",
		maxMembers: null,
	}),
	plan({
		id: "plan-enterprise",
		slug: "enterprise",
		serialId: 5,
		monthlyPrice: 0,
		annualPrice: 0,
		stripeMonthlyPriceId: null,
		stripeAnnualPriceId: null,
		maxMembers: null,
	}),
];

/* biome-ignore lint/suspicious/noExplicitAny: matches the loose Prisma where shapes used by the services */
function findPlan({ where }: { where: any }) {
	const found = PLANS.find((p) => {
		if (where.serialId !== undefined) return p.serialId === where.serialId;
		if (where.id !== undefined) return p.id === where.id;
		if (where.OR)
			return where.OR.some(
				(c: Record<string, string>) =>
					(c.stripeMonthlyPriceId &&
						c.stripeMonthlyPriceId === p.stripeMonthlyPriceId) ||
					(c.stripeAnnualPriceId && c.stripeAnnualPriceId === p.stripeAnnualPriceId),
			);
		return false;
	});
	return Promise.resolve(found ?? null);
}

async function build(opts: { members?: number } = {}) {
	const { SYSTEM_ROLE_IDS } = await import("../../role/role.constants");
	const prisma = fakePrisma();
	const stripe = fakeStripe();
	const history = { record: vi.fn(), list: vi.fn() };
	prisma.user.findUnique.mockResolvedValue({ lastOrgId: "org-1" });
	prisma.organizationMember.findUnique.mockResolvedValue({
		roleId: SYSTEM_ROLE_IDS.OWNER,
	});
	prisma.organizationMember.count.mockResolvedValue(opts.members ?? 2);
	prisma.organization.findUnique.mockResolvedValue({
		id: "org-1",
		stripeSubscriptionId: "sub_1",
		subscriptionStatus: "active",
		subscriptionPeriodEnd: new Date(PERIOD_END * 1000),
		createdAt: new Date("2025-01-01T00:00:00Z"),
		plan: PLANS[2],
	});
	prisma.plan.findFirst.mockImplementation(findPlan);
	stripe.subscriptionSchedules.create.mockResolvedValue({
		id: "sched_new",
		phases: [{ start_date: PERIOD_START, end_date: PERIOD_END }],
	});
	stripe.subscriptionSchedules.update.mockResolvedValue(
		subscriptionSchedule({ id: "sched_new" }),
	);

	const organizations = new BillingOrganizationService(prisma as never);
	const stripeService = { getClient: () => stripe, isConfigured: () => true };
	const schedules = new SubscriptionScheduleService(
		stripeService as never,
		organizations,
		history as never,
	);
	const lifecycle = new SubscriptionLifecycleService(
		organizations,
		stripeService as never,
		history as never,
		schedules,
	);
	const billing = new BillingService(
		prisma as never,
		stripeService as never,
		organizations,
		{} as never,
		schedules,
		{ appUrl: "http://localhost" } as never,
	);
	return { lifecycle, billing, stripe, history, prisma };
}

describe("SubscriptionLifecycleService downgrade", () => {
	it("downgrade schedules the cheaper plan for the period end", async () => {
		const { lifecycle, stripe, history } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(subscription());

		const res = await lifecycle.scheduleDowngrade("owner-1", undefined, {
			plan_id: 3,
		});

		expect(stripe.subscriptionSchedules.update).toHaveBeenCalledWith(
			"sched_new",
			expect.objectContaining({
				metadata: expect.objectContaining({
					kind: "downgrade",
					targetPlanId: "plan-starter",
				}),
			}),
		);
		expect(history.record).toHaveBeenCalledWith({
			organizationId: "org-1",
			type: "downgrade_scheduled",
			actorId: "owner-1",
			from: { planId: "plan-pro", interval: "monthly" },
			to: { planId: "plan-starter", interval: "monthly" },
		});
		expect(res).toEqual({
			subscription_uuid: "sub_1",
			scheduled_downgrade_plan_id: 3,
			effective_at: new Date(PERIOD_END * 1000).toISOString(),
			over_limit_features: [],
		});
	});

	it("scheduling a second change replaces the first", async () => {
		const { lifecycle, stripe, history } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(
			subscription({
				schedule: subscriptionSchedule({
					id: "sched_old",
					metadata: {
						kind: "downgrade",
						organizationId: "org-1",
						targetPlanId: "plan-starter",
						targetInterval: "monthly",
					},
				}),
			}),
		);

		await lifecycle.scheduleDowngrade("owner-1", undefined, { plan_id: 3 });

		expect(stripe.subscriptionSchedules.release).toHaveBeenCalledWith(
			"sched_old",
		);
		expect(
			stripe.subscriptionSchedules.release.mock.invocationCallOrder[0],
		).toBeLessThan(
			stripe.subscriptionSchedules.create.mock.invocationCallOrder[0],
		);
		expect(history.record.mock.calls.map(([row]) => row.type)).toEqual([
			"downgrade_cancelled",
			"downgrade_scheduled",
		]);
		expect(history.record.mock.calls[0][0].metadata).toEqual({
			reason: "replaced",
		});
	});

	it("downgrade refuses a more expensive plan", async () => {
		const { lifecycle, stripe } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(subscription());
		await expect(
			lifecycle.scheduleDowngrade("owner-1", undefined, { plan_id: 7 }),
		).rejects.toMatchObject({
			status: 400,
			response: { error_code: "downgrade_not_allowed" },
		});
		expect(stripe.subscriptionSchedules.create).not.toHaveBeenCalled();
	});

	it("downgrade refuses the current plan and another interval", async () => {
		const { lifecycle, stripe } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(subscription());
		for (const plan_id of [5, 4]) {
			await expect(
				lifecycle.scheduleDowngrade("owner-1", undefined, { plan_id }),
			).rejects.toMatchObject({
				response: { error_code: "downgrade_not_allowed" },
			});
		}
		expect(stripe.subscriptionSchedules.create).not.toHaveBeenCalled();
	});

	it("downgrade refuses contact-sales plans", async () => {
		const { lifecycle, stripe } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(subscription());
		await expect(
			lifecycle.scheduleDowngrade("owner-1", undefined, { plan_id: 9 }),
		).rejects.toMatchObject({
			response: { error_code: "downgrade_not_allowed" },
		});
		expect(stripe.subscriptionSchedules.create).not.toHaveBeenCalled();
	});

	it("downgrade refuses Free until the Free path exists", async () => {
		const { lifecycle, stripe } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(subscription());
		await expect(
			lifecycle.scheduleDowngrade("owner-1", undefined, { plan_id: 1 }),
		).rejects.toMatchObject({
			response: { error_code: "downgrade_not_allowed" },
		});
		expect(stripe.subscriptions.update).not.toHaveBeenCalled();
	});

	it("downgrade refuses a subscription that is cancelling", async () => {
		const { lifecycle, stripe } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(
			subscription({ cancel_at_period_end: true }),
		);
		await expect(
			lifecycle.scheduleDowngrade("owner-1", undefined, { plan_id: 3 }),
		).rejects.toMatchObject({
			response: { error_code: "downgrade_not_allowed" },
		});
		expect(stripe.subscriptionSchedules.create).not.toHaveBeenCalled();
	});

	it("downgrade over the member limit returns 422 with the list", async () => {
		const { lifecycle, stripe, history } = await build({ members: 6 });
		stripe.subscriptions.retrieve.mockResolvedValue(subscription());
		const error = await lifecycle
			.scheduleDowngrade("owner-1", undefined, { plan_id: 3 })
			.catch((e) => e);
		expect(error.getStatus()).toBe(422);
		expect(error.getResponse()).toMatchObject({
			error_code: "downgrade_over_limit",
			errors: {
				code: "downgrade_over_limit",
				over_limit_features: [
					{ feature_key: "agents", used_value: 6, new_limit: 5 },
				],
			},
		});
		expect(stripe.subscriptionSchedules.create).not.toHaveBeenCalled();
		expect(history.record).not.toHaveBeenCalled();
	});

	it("preview reports period end and no deletion impact", async () => {
		const { lifecycle, stripe } = await build({ members: 6 });
		stripe.subscriptions.retrieve.mockResolvedValue(subscription());
		const res = await lifecycle.previewDowngrade("owner-1", undefined, {
			plan_id: 3,
		});
		expect(res).toEqual({
			effective_at: new Date(PERIOD_END * 1000).toISOString(),
			over_limit_features: [
				{ feature_key: "agents", used_value: 6, new_limit: 5 },
			],
			deletion_impact: null,
		});
		expect(stripe.subscriptionSchedules.create).not.toHaveBeenCalled();
	});

	it("cancel downgrade releases the schedule", async () => {
		const { lifecycle, stripe, history } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(
			subscription({ schedule: subscriptionSchedule() }),
		);
		const res = await lifecycle.cancelScheduledDowngrade("owner-1", undefined);
		expect(stripe.subscriptionSchedules.release).toHaveBeenCalledWith("sched_1");
		expect(history.record).toHaveBeenCalledWith(
			expect.objectContaining({ type: "downgrade_cancelled", actorId: "owner-1" }),
		);
		expect(history.record.mock.calls[0][0]).not.toHaveProperty("metadata");
		expect(res).toEqual({
			subscription_uuid: "sub_1",
			scheduled_downgrade_plan_id: null,
		});
	});

	it("cancel downgrade refuses when no downgrade is scheduled", async () => {
		const { lifecycle, stripe } = await build();
		stripe.subscriptions.retrieve.mockResolvedValueOnce(subscription());
		await expect(
			lifecycle.cancelScheduledDowngrade("owner-1", undefined),
		).rejects.toMatchObject({ response: { error_code: "no_scheduled_change" } });

		stripe.subscriptions.retrieve.mockResolvedValueOnce(
			subscription({
				schedule: subscriptionSchedule({
					metadata: {
						kind: "switch_to_monthly",
						targetPlanId: "plan-pro",
						targetInterval: "monthly",
					},
				}),
			}),
		);
		await expect(
			lifecycle.cancelScheduledDowngrade("owner-1", undefined),
		).rejects.toMatchObject({ response: { error_code: "no_scheduled_change" } });
		expect(stripe.subscriptionSchedules.release).not.toHaveBeenCalled();
	});

	it("current reports the scheduled downgrade plan", async () => {
		const { billing, stripe } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(
			subscription({ schedule: subscriptionSchedule() }),
		);
		const res = await billing.getCurrentSubscription("owner-1", undefined);
		expect(stripe.subscriptions.retrieve).toHaveBeenCalledWith("sub_1", {
			expand: ["items.data.price", "schedule"],
		});
		expect(res).toMatchObject({
			plan_id: 5,
			scheduled_downgrade_plan_id: 3,
			cancel_at_period_end: false,
			auto_renew: true,
		});
	});

	it("current hides the cancellation behind a Free downgrade", async () => {
		const { billing, stripe } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(
			subscription({
				cancel_at_period_end: true,
				metadata: { downgradeToPlanId: "plan-free" },
			}),
		);
		const res = await billing.getCurrentSubscription("owner-1", undefined);
		expect(res).toMatchObject({
			scheduled_downgrade_plan_id: 1,
			cancel_at_period_end: false,
			auto_renew: false,
		});
	});
});
