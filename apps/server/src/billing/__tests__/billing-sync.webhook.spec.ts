import { Logger } from "@nestjs/common";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BillingOrganizationService } from "../services/billing-organization.service";
import { BillingSyncService } from "../billing-sync.service";
import { SubscriptionHistoryService } from "../subscription-history.service";
import { SubscriptionScheduleService } from "../services/subscription-schedule.service";
import {
	fakePrisma,
	fakeRedis,
	fakeStripe,
	LAST_PHASE,
	plan,
	subscription,
	subscriptionSchedule,
} from "./fakes";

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

interface OrgState {
	id: string;
	planId: string;
	stripeSubscriptionId: string | null;
	subscriptionStatus: string | null;
}

function build(orgOverrides: Partial<OrgState> = {}) {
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
		new SubscriptionScheduleService(
			stripeService as never,
			organizations,
			history,
		),
	);

	const org: OrgState = {
		id: "org-1",
		planId: "plan-pro",
		stripeSubscriptionId: "sub_1",
		subscriptionStatus: "active",
		...orgOverrides,
	};
	// Matches by subscription id first, then falls back to the customer.
	prisma.organization.findFirst.mockImplementation(
		/* biome-ignore lint/suspicious/noExplicitAny: Prisma where clause */
		async ({ where }: any) => {
			if ("stripeSubscriptionId" in where)
				return where.stripeSubscriptionId === org.stripeSubscriptionId
					? { ...org }
					: null;
			return where.stripeCustomerId === "cus_1" ? { ...org } : null;
		},
	);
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

	// What `subscriptions.retrieve` returns now, by id; unknown ids are missing.
	/* biome-ignore lint/suspicious/noExplicitAny: loose Stripe subscription shape */
	const stripeNow: Record<string, any> = {};
	stripe.subscriptions.retrieve.mockImplementation(async (id: string) => {
		if (stripeNow[id]) return stripeNow[id];
		throw Object.assign(new Error(`No such subscription: '${id}'`), {
			code: "resource_missing",
		});
	});

	/* biome-ignore lint/suspicious/noExplicitAny: loose Stripe event shape */
	const deliver = (event: any) => {
		stripe.webhooks.constructEvent.mockReturnValue(event);
		return sync.handleWebhook(Buffer.from("{}"), "sig");
	};
	return { prisma, redis, stripe, stripeNow, deliver };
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

	it("an applied scheduled change releases the schedule left in its last phase", async () => {
		const { prisma, stripe, deliver } = build();
		stripe.subscriptionSchedules.retrieve.mockResolvedValue(
			subscriptionSchedule(LAST_PHASE),
		);
		await deliver({
			id: "evt_applied",
			type: "customer.subscription.updated",
			data: {
				object: subscription({
					schedule: "sched_1",
					items: { data: [itemWith("price_starter_m")] },
				}),
				previous_attributes: {
					items: { data: [{ id: "si_1", price: { id: "price_pro_m" } }] },
				},
			},
		});

		expect(stripe.subscriptionSchedules.retrieve).toHaveBeenCalledWith("sched_1");
		expect(stripe.subscriptionSchedules.release).toHaveBeenCalledWith("sched_1");
		expect(prisma.subscriptionEvent.upsert).toHaveBeenCalledTimes(1);
		expect(prisma.subscriptionEvent.upsert.mock.calls[0][0].create.type).toBe(
			"downgrade_applied",
		);
	});

	it("a schedule that has not reached its last phase is kept", async () => {
		const { stripe, deliver } = build();
		stripe.subscriptionSchedules.retrieve.mockResolvedValue(
			subscriptionSchedule(),
		);
		await deliver({
			id: "evt_upgrade",
			type: "customer.subscription.updated",
			data: {
				object: subscription({
					schedule: "sched_1",
					items: { data: [itemWith("price_starter_m")] },
				}),
				previous_attributes: {
					items: { data: [{ id: "si_1", price: { id: "price_pro_m" } }] },
				},
			},
		});
		expect(stripe.subscriptionSchedules.release).not.toHaveBeenCalled();
	});

	it("an update without a price change does not look at the schedule", async () => {
		const { stripe, deliver } = build();
		await deliver({
			id: "evt_status",
			type: "customer.subscription.updated",
			data: {
				object: subscription({ schedule: "sched_1" }),
				previous_attributes: { status: "past_due" },
			},
		});
		expect(stripe.subscriptionSchedules.retrieve).not.toHaveBeenCalled();
		expect(stripe.subscriptionSchedules.release).not.toHaveBeenCalled();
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

	it("annual Starter to monthly Pro records upgraded (monthly equivalents)", async () => {
		const { prisma, deliver } = build();
		await deliver({
			id: "evt_3e",
			type: "customer.subscription.updated",
			data: {
				object: subscription({ items: { data: [itemWith("price_pro_m")] } }),
				previous_attributes: {
					items: {
						data: [
							{
								id: "si_1",
								price: { id: "price_starter_y", recurring: { interval: "year" } },
							},
						],
					},
				},
			},
		});

		const [args] = prisma.subscriptionEvent.upsert.mock.calls[0];
		expect(args.create).toMatchObject({
			type: "upgraded",
			fromPlanId: "plan-starter",
			fromInterval: "annually",
			toPlanId: "plan-pro",
			toInterval: "monthly",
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

describe("BillingSyncService webhook ownership", () => {
	const endedOnFree = () =>
		subscription({
			status: "canceled",
			cancel_at_period_end: true,
			metadata: { downgradeToPlanId: "plan-free" },
		});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("late events for a subscription handed over to Free change nothing", async () => {
		const warn = vi
			.spyOn(Logger.prototype, "warn")
			.mockImplementation(() => undefined);
		const { prisma, redis, stripe, deliver } = build({
			planId: "plan-free",
			stripeSubscriptionId: null,
		});
		stripe.subscriptions.retrieve.mockResolvedValue(endedOnFree());

		await deliver({
			id: "evt_10",
			type: "invoice.paid",
			data: {
				object: {
					status: "paid",
					parent: { subscription_details: { subscription: "sub_1" } },
				},
			},
		});
		await deliver({
			id: "evt_11",
			type: "customer.subscription.updated",
			data: {
				object: endedOnFree(),
				previous_attributes: { status: "active" },
			},
		});

		expect(prisma.organization.update).not.toHaveBeenCalled();
		expect(redis.del).not.toHaveBeenCalled();
		expect(prisma.subscriptionEvent.upsert).not.toHaveBeenCalled();
		expect(warn).toHaveBeenCalledTimes(2);
	});

	it("a deleted event for an old subscription leaves the newer one alone", async () => {
		const warn = vi
			.spyOn(Logger.prototype, "warn")
			.mockImplementation(() => undefined);
		const { prisma, stripe, stripeNow, deliver } = build({
			stripeSubscriptionId: "sub_2",
		});
		stripeNow.sub_1 = endedOnFree();

		await deliver({
			id: "evt_12",
			type: "customer.subscription.deleted",
			data: { object: endedOnFree() },
		});
		await deliver({
			id: "evt_13",
			type: "customer.subscription.deleted",
			data: { object: subscription({ status: "canceled" }) },
		});

		expect(prisma.organization.update).not.toHaveBeenCalled();
		expect(prisma.subscriptionEvent.upsert).not.toHaveBeenCalled();
		expect(stripe.subscriptions.cancel).not.toHaveBeenCalled();
		expect(warn).toHaveBeenCalledTimes(2);
	});

	it("a retried Free hand-over still writes its history row", async () => {
		const { prisma, deliver } = build({
			planId: "plan-free",
			stripeSubscriptionId: null,
		});

		await deliver({
			id: "evt_8",
			type: "customer.subscription.deleted",
			data: { object: endedOnFree() },
		});

		expect(prisma.organization.update).not.toHaveBeenCalled();
		const [args] = prisma.subscriptionEvent.upsert.mock.calls[0];
		expect(args.where).toEqual({ dedupeKey: "evt:evt_8" });
		expect(args.create).toMatchObject({ type: "downgrade_applied" });
	});

	it("created attaches a new subscription to a workspace with none", async () => {
		const { prisma, stripe, stripeNow, deliver } = build({
			planId: "plan-free",
			stripeSubscriptionId: null,
			subscriptionStatus: "active",
		});
		stripeNow.sub_2 = subscription({ id: "sub_2" });

		await deliver({
			id: "evt_14",
			type: "customer.subscription.created",
			data: { object: subscription({ id: "sub_2" }) },
		});

		expect(prisma.organization.update).toHaveBeenCalledWith({
			where: { id: "org-1" },
			data: expect.objectContaining({
				stripeSubscriptionId: "sub_2",
				planId: "plan-pro",
				subscriptionStatus: "active",
			}),
		});
		expect(prisma.subscriptionEvent.upsert).toHaveBeenCalledTimes(1);
		expect(stripe.subscriptions.cancel).not.toHaveBeenCalled();
	});

	it("created replaces a subscription that has ended", async () => {
		const { prisma, stripeNow, deliver } = build({
			subscriptionStatus: "cancelled",
		});
		stripeNow.sub_2 = subscription({ id: "sub_2" });

		await deliver({
			id: "evt_15",
			type: "customer.subscription.created",
			data: { object: subscription({ id: "sub_2" }) },
		});

		expect(prisma.organization.update).toHaveBeenCalledWith({
			where: { id: "org-1" },
			data: expect.objectContaining({ stripeSubscriptionId: "sub_2" }),
		});
	});

	it("a past_due workspace takes a new subscription and cancels the old one", async () => {
		const { prisma, stripe, stripeNow, deliver } = build({
			subscriptionStatus: "past_due",
		});
		stripeNow.sub_2 = subscription({ id: "sub_2" });

		await deliver({
			id: "evt_16",
			type: "customer.subscription.created",
			data: { object: subscription({ id: "sub_2" }) },
		});

		expect(stripe.subscriptions.cancel).toHaveBeenCalledTimes(1);
		expect(stripe.subscriptions.cancel).toHaveBeenCalledWith("sub_1", {
			prorate: false,
		});
		expect(prisma.organization.update).toHaveBeenCalledWith({
			where: { id: "org-1" },
			data: expect.objectContaining({
				stripeSubscriptionId: "sub_2",
				subscriptionStatus: "active",
			}),
		});
		expect(prisma.subscriptionEvent.upsert).toHaveBeenCalledTimes(1);
		const [args] = prisma.subscriptionEvent.upsert.mock.calls[0];
		expect(args.create).toMatchObject({ type: "created" });
	});

	it("an active workspace ignores another live subscription", async () => {
		const warn = vi
			.spyOn(Logger.prototype, "warn")
			.mockImplementation(() => undefined);
		const { prisma, stripe, stripeNow, deliver } = build();
		stripeNow.sub_2 = subscription({ id: "sub_2" });

		await deliver({
			id: "evt_17",
			type: "customer.subscription.created",
			data: { object: subscription({ id: "sub_2" }) },
		});

		expect(stripe.subscriptions.cancel).not.toHaveBeenCalled();
		expect(prisma.organization.update).not.toHaveBeenCalled();
		expect(prisma.subscriptionEvent.upsert).not.toHaveBeenCalled();
		expect(warn).toHaveBeenCalledTimes(1);
	});

	it("a retried pre-cancellation update after the Free hand-over is ignored", async () => {
		const warn = vi
			.spyOn(Logger.prototype, "warn")
			.mockImplementation(() => undefined);
		const { prisma, stripeNow, deliver } = build({
			planId: "plan-free",
			stripeSubscriptionId: null,
		});
		stripeNow.sub_1 = endedOnFree();

		await deliver({
			id: "evt_18",
			type: "customer.subscription.updated",
			data: {
				// The snapshot from before the cancellation still says active.
				object: subscription({
					status: "active",
					cancel_at_period_end: true,
					metadata: { downgradeToPlanId: "plan-free" },
				}),
				previous_attributes: { cancel_at_period_end: false },
			},
		});

		expect(prisma.organization.update).not.toHaveBeenCalled();
		expect(prisma.subscriptionEvent.upsert).not.toHaveBeenCalled();
		expect(warn).toHaveBeenCalledTimes(1);
	});

	it("an old subscription that is already cancelled does not block the attach", async () => {
		const { prisma, stripe, stripeNow, deliver } = build({
			subscriptionStatus: "past_due",
		});
		stripeNow.sub_1 = subscription({ status: "canceled" });
		stripeNow.sub_2 = subscription({ id: "sub_2" });
		stripe.subscriptions.cancel.mockRejectedValue(
			Object.assign(new Error("This subscription is already canceled."), {
				code: "subscription_canceled",
			}),
		);

		await deliver({
			id: "evt_19",
			type: "customer.subscription.created",
			data: { object: subscription({ id: "sub_2" }) },
		});

		expect(prisma.organization.update).toHaveBeenCalledWith({
			where: { id: "org-1" },
			data: expect.objectContaining({ stripeSubscriptionId: "sub_2" }),
		});
	});

	it("an old subscription that is gone does not block the attach", async () => {
		const { prisma, stripe, stripeNow, deliver } = build({
			subscriptionStatus: "past_due",
		});
		stripeNow.sub_2 = subscription({ id: "sub_2" });
		stripe.subscriptions.cancel.mockRejectedValue(
			Object.assign(new Error("No such subscription: 'sub_1'"), {
				code: "resource_missing",
			}),
		);

		await deliver({
			id: "evt_20",
			type: "customer.subscription.created",
			data: { object: subscription({ id: "sub_2" }) },
		});

		expect(prisma.organization.update).toHaveBeenCalledWith({
			where: { id: "org-1" },
			data: expect.objectContaining({ stripeSubscriptionId: "sub_2" }),
		});
	});

	it("a failed cancel of a live old subscription fails the webhook for a retry", async () => {
		const error = vi
			.spyOn(Logger.prototype, "error")
			.mockImplementation(() => undefined);
		const { prisma, stripe, stripeNow, deliver } = build({
			subscriptionStatus: "past_due",
		});
		stripeNow.sub_1 = subscription({ status: "past_due" });
		stripeNow.sub_2 = subscription({ id: "sub_2" });
		stripe.subscriptions.cancel.mockRejectedValue(new Error("Stripe is down"));

		await expect(
			deliver({
				id: "evt_21",
				type: "customer.subscription.created",
				data: { object: subscription({ id: "sub_2" }) },
			}),
		).rejects.toThrow("Stripe is down");

		expect(prisma.organization.update).not.toHaveBeenCalled();
		expect(prisma.subscriptionEvent.upsert).not.toHaveBeenCalled();
		expect(error).toHaveBeenCalled();
	});
});
