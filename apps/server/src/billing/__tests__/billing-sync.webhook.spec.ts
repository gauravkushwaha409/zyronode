import { Logger } from "@nestjs/common";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BillingOrganizationService } from "../billing-organization.service";
import { BillingSyncService } from "../billing-sync.service";
import { SubscriptionHistoryService } from "../subscription-history.service";
import { fakePrisma, fakeRedis, fakeStripe, plan, subscription } from "./fakes";

const PLANS = [
	plan(),
	plan({
		id: "plan-starter",
		serialId: 1,
		slug: "starter",
		name: "Starter",
		monthlyPrice: 10,
		annualPrice: 100,
		stripeMonthlyPriceId: "price_starter_m",
		stripeAnnualPriceId: "price_starter_y",
	}),
	plan({
		id: "plan-free",
		serialId: 3,
		slug: "free",
		name: "Free",
		monthlyPrice: 0,
		annualPrice: 0,
		stripeMonthlyPriceId: null,
		stripeAnnualPriceId: null,
	}),
];

const PERIOD_START = 1767225600;

function build() {
	const prisma = fakePrisma();
	const redis = fakeRedis();
	const stripe = fakeStripe();
	const stripeService = {
		getClient: () => stripe,
		webhookSecret: () => "whsec",
	};
	const organizations = new BillingOrganizationService(prisma as never);
	const history = new SubscriptionHistoryService(prisma as never);
	const sync = new BillingSyncService(
		prisma as never,
		redis as never,
		stripeService as never,
		organizations,
		history,
	);

	prisma.organization.findFirst.mockResolvedValue({
		id: "org-1",
		planId: "plan-pro",
		stripeSubscriptionId: "sub_1",
	});
	prisma.organization.findUnique.mockResolvedValue({
		members: [{ userId: "user-1" }, { userId: "user-2" }],
	});
	prisma.plan.findFirst.mockImplementation(
		/* biome-ignore lint/suspicious/noExplicitAny: Prisma where clause */
		async ({ where }: any) => {
			const ids: string[] = (where.OR ?? []).flatMap(
				(clause: Record<string, string>) => Object.values(clause),
			);
			return (
				PLANS.find(
					(p) =>
						ids.includes(p.stripeMonthlyPriceId) ||
						ids.includes(p.stripeAnnualPriceId),
				) ?? null
			);
		},
	);

	/* biome-ignore lint/suspicious/noExplicitAny: loose Stripe event shape */
	const deliver = (event: any) => {
		stripe.webhooks.constructEvent.mockReturnValue(event);
		return sync.handleWebhook(Buffer.from("{}"), "sig");
	};
	return { prisma, redis, deliver };
}

function itemWith(priceId: string, interval: "month" | "year" = "month") {
	return {
		id: "si_1",
		price: { id: priceId, recurring: { interval } },
		current_period_start: PERIOD_START,
		current_period_end: 1769904000,
	};
}

describe("BillingSyncService webhook history", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("retried event writes one row", async () => {
		const { prisma, deliver } = build();
		const event = {
			id: "evt_1",
			type: "customer.subscription.created",
			data: { object: subscription() },
		};

		await deliver(event);
		await deliver(event);

		expect(prisma.subscriptionEvent.create).not.toHaveBeenCalled();
		expect(prisma.subscriptionEvent.upsert).toHaveBeenCalledTimes(2);
		for (const [args] of prisma.subscriptionEvent.upsert.mock.calls) {
			expect(args.where).toEqual({ dedupeKey: "evt:evt_1" });
			expect(args.create).toMatchObject({
				organizationId: "org-1",
				type: "created",
				toPlanId: "plan-pro",
				toInterval: "monthly",
				dedupeKey: "evt:evt_1",
			});
		}
	});

	it("price change from a schedule records downgrade_applied", async () => {
		const { prisma, deliver } = build();
		await deliver({
			id: "evt_2",
			type: "customer.subscription.updated",
			data: {
				object: subscription({ items: { data: [itemWith("price_starter_m")] } }),
				previous_attributes: {
					items: {
						data: [
							{
								id: "si_1",
								price: { id: "price_pro_m", recurring: { interval: "month" } },
							},
						],
					},
				},
			},
		});

		expect(prisma.subscriptionEvent.upsert).toHaveBeenCalledTimes(1);
		const [args] = prisma.subscriptionEvent.upsert.mock.calls[0];
		const key = `plan-change:sub_1:price_starter_m:${PERIOD_START}`;
		expect(args.where).toEqual({ dedupeKey: key });
		expect(args.create).toMatchObject({
			organizationId: "org-1",
			type: "downgrade_applied",
			fromPlanId: "plan-pro",
			fromInterval: "monthly",
			toPlanId: "plan-starter",
			toInterval: "monthly",
			actorId: null,
			dedupeKey: key,
		});
		expect(args.update).toEqual({});
	});

	it("annual to monthly records cycle_switch_to_monthly_applied", async () => {
		const { prisma, deliver } = build();
		await deliver({
			id: "evt_3",
			type: "customer.subscription.updated",
			data: {
				object: subscription({ items: { data: [itemWith("price_pro_m")] } }),
				// Only the id: the interval comes from the plan's price columns.
				previous_attributes: {
					items: { data: [{ id: "si_1", price: "price_pro_y" }] },
				},
			},
		});

		expect(prisma.subscriptionEvent.upsert).toHaveBeenCalledTimes(1);
		const [args] = prisma.subscriptionEvent.upsert.mock.calls[0];
		expect(args.where).toEqual({
			dedupeKey: `plan-change:sub_1:price_pro_m:${PERIOD_START}`,
		});
		expect(args.create).toMatchObject({
			type: "cycle_switch_to_monthly_applied",
			fromPlanId: "plan-pro",
			fromInterval: "annually",
			toPlanId: "plan-pro",
			toInterval: "monthly",
			actorId: null,
		});
	});

	it("monthly to annual records cycle_switched_to_annual", async () => {
		const { prisma, deliver } = build();
		await deliver({
			id: "evt_3b",
			type: "customer.subscription.updated",
			data: {
				object: subscription({
					items: { data: [itemWith("price_pro_y", "year")] },
				}),
				previous_attributes: {
					items: { data: [{ id: "si_1", price: "price_pro_m" }] },
				},
			},
		});

		const [args] = prisma.subscriptionEvent.upsert.mock.calls[0];
		expect(args.create).toMatchObject({
			type: "cycle_switched_to_annual",
			fromInterval: "monthly",
			toInterval: "annually",
		});
	});

	it("moving to a dearer plan records upgraded", async () => {
		const { prisma, deliver } = build();
		await deliver({
			id: "evt_3c",
			type: "customer.subscription.updated",
			data: {
				object: subscription({ items: { data: [itemWith("price_pro_m")] } }),
				previous_attributes: {
					items: { data: [{ id: "si_1", price: "price_starter_m" }] },
				},
			},
		});

		const [args] = prisma.subscriptionEvent.upsert.mock.calls[0];
		expect(args.create).toMatchObject({
			type: "upgraded",
			fromPlanId: "plan-starter",
			toPlanId: "plan-pro",
		});
	});

	it("price change to a price no plan sells writes no plan-change row", async () => {
		const { prisma, deliver } = build();
		const warn = vi
			.spyOn(Logger.prototype, "warn")
			.mockImplementation(() => undefined);
		await deliver({
			id: "evt_3d",
			type: "customer.subscription.updated",
			data: {
				object: subscription({ items: { data: [itemWith("price_legacy")] } }),
				previous_attributes: {
					items: { data: [{ id: "si_1", price: "price_pro_m" }] },
				},
			},
		});

		expect(prisma.subscriptionEvent.upsert).not.toHaveBeenCalled();
		expect(warn).toHaveBeenCalledWith(
			expect.stringContaining("price_pro_m -> price_legacy"),
		);
	});

	it("past_due then active records recovered", async () => {
		const { prisma, deliver } = build();
		await deliver({
			id: "evt_4",
			type: "customer.subscription.updated",
			data: {
				object: subscription({ status: "active" }),
				previous_attributes: { status: "past_due" },
			},
		});

		expect(prisma.subscriptionEvent.upsert).toHaveBeenCalledTimes(1);
		const [args] = prisma.subscriptionEvent.upsert.mock.calls[0];
		expect(args.where).toEqual({ dedupeKey: "evt:evt_4" });
		expect(args.create).toMatchObject({
			organizationId: "org-1",
			type: "recovered",
		});
	});

	it("into past_due records past_due, into paused records suspended", async () => {
		const { prisma, deliver } = build();
		await deliver({
			id: "evt_5",
			type: "customer.subscription.updated",
			data: {
				object: subscription({ status: "past_due" }),
				previous_attributes: { status: "active" },
			},
		});
		await deliver({
			id: "evt_6",
			type: "customer.subscription.updated",
			data: {
				object: subscription({ status: "paused" }),
				previous_attributes: { status: "active" },
			},
		});

		const types = prisma.subscriptionEvent.upsert.mock.calls.map(
			([args]) => args.create.type,
		);
		expect(types).toEqual(["past_due", "suspended"]);
	});

	it("one event with a price and a status change writes both rows", async () => {
		const { prisma, deliver } = build();
		await deliver({
			id: "evt_7",
			type: "customer.subscription.updated",
			data: {
				object: subscription({
					status: "active",
					items: { data: [itemWith("price_starter_m")] },
				}),
				previous_attributes: {
					status: "past_due",
					items: { data: [{ id: "si_1", price: "price_pro_m" }] },
				},
			},
		});

		const rows = prisma.subscriptionEvent.upsert.mock.calls.map(([args]) => [
			args.where.dedupeKey,
			args.create.type,
		]);
		expect(rows).toEqual([
			[`plan-change:sub_1:price_starter_m:${PERIOD_START}`, "downgrade_applied"],
			["evt:evt_7", "recovered"],
		]);
	});

	it("deleted with a Free tag moves the workspace to Free and clears Stripe ids", async () => {
		const { prisma, redis, deliver } = build();
		await deliver({
			id: "evt_8",
			type: "customer.subscription.deleted",
			data: {
				object: subscription({
					status: "canceled",
					cancel_at_period_end: true,
					metadata: { downgradeToPlanId: "plan-free" },
				}),
			},
		});

		expect(prisma.organization.update).toHaveBeenCalledTimes(1);
		expect(prisma.organization.update).toHaveBeenCalledWith({
			where: { id: "org-1" },
			data: {
				planId: "plan-free",
				stripeSubscriptionId: null,
				subscriptionPeriodEnd: null,
				subscriptionStatus: "active",
			},
		});
		expect(redis.del).toHaveBeenCalledTimes(2);
		expect(prisma.subscriptionEvent.upsert).toHaveBeenCalledTimes(1);
		const [args] = prisma.subscriptionEvent.upsert.mock.calls[0];
		expect(args.where).toEqual({ dedupeKey: "evt:evt_8" });
		expect(args.create).toMatchObject({
			organizationId: "org-1",
			type: "downgrade_applied",
			fromPlanId: "plan-pro",
			fromInterval: "monthly",
			toPlanId: "plan-free",
			toInterval: "monthly",
			actorId: null,
		});
	});

	it("deleted without a tag records cancelled and keeps the plan", async () => {
		const { prisma, deliver } = build();
		await deliver({
			id: "evt_9",
			type: "customer.subscription.deleted",
			data: {
				object: subscription({
					status: "canceled",
					metadata: { downgradeToPlanId: "" },
				}),
			},
		});

		expect(prisma.organization.update).toHaveBeenCalledTimes(1);
		expect(prisma.organization.update).toHaveBeenCalledWith({
			where: { id: "org-1" },
			data: expect.objectContaining({
				planId: "plan-pro",
				stripeSubscriptionId: "sub_1",
				subscriptionStatus: "cancelled",
			}),
		});
		expect(prisma.subscriptionEvent.upsert).toHaveBeenCalledTimes(1);
		const [args] = prisma.subscriptionEvent.upsert.mock.calls[0];
		expect(args.where).toEqual({ dedupeKey: "evt:evt_9" });
		expect(args.create).toMatchObject({
			organizationId: "org-1",
			type: "cancelled",
		});
	});
});
