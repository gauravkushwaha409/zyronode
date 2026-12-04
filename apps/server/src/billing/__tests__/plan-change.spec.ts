import { describe, expect, it } from "vitest";
import { LAST_PHASE, subscription, subscriptionSchedule } from "./fakes";
import { build, PERIOD_END, PERIOD_START } from "./lifecycle-harness";

const MONTH = { interval: "month" };
const YEAR = { interval: "year" };

function onPrice(id: string, recurring = MONTH, periodStart = PERIOD_START) {
	return {
		items: {
			data: [
				{
					id: "si_1",
					price: { id, recurring },
					current_period_start: periodStart,
					current_period_end: PERIOD_END,
				},
			],
		},
	};
}

/** What `subscriptions.update` returns once the prorated invoice is paid. */
function paidOn(id: string, recurring = MONTH) {
	return subscription({
		...onPrice(id, recurring),
		latest_invoice: { status: "paid" },
	});
}

const yearlyPro = () => subscription(onPrice("price_pro_y", YEAR));

describe("upgrade", () => {
	it("upgrade with a pending cancellation resumes first", async () => {
		const { billing, stripe, history } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(
			subscription({ cancel_at_period_end: true }),
		);
		stripe.subscriptions.update
			.mockResolvedValueOnce(subscription())
			.mockResolvedValueOnce(paidOn("price_biz_m"));

		const res = await billing.upgradeSubscription("owner-1", undefined, 7);

		expect(stripe.subscriptions.update.mock.calls[0]).toEqual([
			"sub_1",
			{ cancel_at_period_end: false, metadata: { downgradeToPlanId: "" } },
		]);
		expect(stripe.subscriptions.update.mock.calls[1][1]).toMatchObject({
			items: [{ id: "si_1", price: "price_biz_m" }],
		});
		expect(history.record.mock.calls.map(([row]) => row.type)).toEqual([
			"resumed",
			"upgraded",
		]);
		expect(history.record.mock.calls[0][0]).toEqual({
			organizationId: "org-1",
			type: "resumed",
			actorId: "owner-1",
		});
		expect(res).toMatchObject({ status: "applied", plan_id: 7 });
	});

	it("upgrade releases a scheduled downgrade as replaced_by_upgrade", async () => {
		const { billing, stripe, history } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(
			subscription({ schedule: subscriptionSchedule() }),
		);
		stripe.subscriptions.update.mockResolvedValue(paidOn("price_biz_m"));

		await billing.upgradeSubscription("owner-1", undefined, 7);

		expect(stripe.subscriptionSchedules.release).toHaveBeenCalledWith("sched_1");
		expect(
			stripe.subscriptionSchedules.release.mock.invocationCallOrder[0],
		).toBeLessThan(stripe.subscriptions.update.mock.invocationCallOrder[0]);
		expect(history.record.mock.calls.map(([row]) => row.type)).toEqual([
			"downgrade_cancelled",
			"upgraded",
		]);
		expect(history.record.mock.calls[0][0].metadata).toEqual({
			reason: "replaced_by_upgrade",
		});
	});

	it("upgrade during the last phase detaches the applied schedule silently", async () => {
		const { billing, stripe, history } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(
			subscription({ schedule: subscriptionSchedule(LAST_PHASE) }),
		);
		stripe.subscriptions.update.mockResolvedValue(paidOn("price_biz_m"));

		await billing.upgradeSubscription("owner-1", undefined, 7);

		expect(stripe.subscriptionSchedules.release).toHaveBeenCalledTimes(1);
		expect(stripe.subscriptionSchedules.release).toHaveBeenCalledWith("sched_1");
		expect(
			stripe.subscriptionSchedules.release.mock.invocationCallOrder[0],
		).toBeLessThan(stripe.subscriptions.update.mock.invocationCallOrder[0]);
		expect(history.record.mock.calls.map(([row]) => row.type)).toEqual([
			"upgraded",
		]);
	});

	it.each([
		["the same price", () => subscription(), 5],
		["a cheaper plan", () => subscription(), 3],
		["the same plan's monthly price from yearly", yearlyPro, 5],
	])("upgrade refuses %s without touching Stripe", async (_, sub, plan_id) => {
		const { billing, stripe, history } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue({
			...sub(),
			cancel_at_period_end: true,
			schedule: subscriptionSchedule(),
		});

		for (const call of [
			() => billing.upgradeSubscription("owner-1", undefined, plan_id),
			() => billing.previewUpgrade("owner-1", undefined, plan_id),
		])
			await expect(call()).rejects.toMatchObject({
				status: 400,
				response: { error_code: "plan_change_not_upgrade" },
			});

		expect(stripe.subscriptions.update).not.toHaveBeenCalled();
		expect(stripe.subscriptionSchedules.release).not.toHaveBeenCalled();
		expect(stripe.invoices.createPreview).not.toHaveBeenCalled();
		expect(history.record).not.toHaveBeenCalled();
	});

	it("upgrade sends no metadata with pending_if_incomplete", async () => {
		const { billing, stripe } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(
			subscription({ cancel_at_period_end: true }),
		);
		stripe.subscriptions.update
			.mockResolvedValueOnce(subscription())
			.mockResolvedValueOnce(paidOn("price_biz_m"));

		await billing.upgradeSubscription("owner-1", undefined, 7);

		const params = stripe.subscriptions.update.mock.calls[1][1];
		expect(params.payment_behavior).toBe("pending_if_incomplete");
		expect(params).not.toHaveProperty("metadata");
	});

	it("applied upgrade records one row keyed by the change", async () => {
		const { billing, stripe, history } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(subscription());
		stripe.subscriptions.update.mockResolvedValue(paidOn("price_biz_m"));

		await billing.upgradeSubscription("owner-1", undefined, 7);

		expect(history.record).toHaveBeenCalledTimes(1);
		expect(history.record).toHaveBeenCalledWith({
			organizationId: "org-1",
			type: "upgraded",
			actorId: "owner-1",
			from: { planId: "plan-pro", interval: "monthly" },
			to: { planId: "plan-business", interval: "monthly" },
			dedupeKey: "plan-change:sub_1:price_biz_m:1764547200",
		});
	});

	it("upgrade judges by the classification the webhook uses", async () => {
		const { billing, stripe, history } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(subscription());

		// Pro monthly $20 -> Starter annual $100 ($8.33 a month): a downgrade.
		await expect(
			billing.upgradeSubscription("owner-1", undefined, 4),
		).rejects.toMatchObject({
			response: { error_code: "plan_change_not_upgrade" },
		});

		expect(stripe.subscriptions.update).not.toHaveBeenCalled();
		expect(history.record).not.toHaveBeenCalled();
	});

	it("an upgrade waiting for the bank's check records nothing yet", async () => {
		const { billing, stripe, history } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(subscription());
		stripe.subscriptions.update.mockResolvedValue(
			subscription({
				latest_invoice: {
					status: "open",
					confirmation_secret: { client_secret: "pi_secret" },
				},
			}),
		);

		const res = await billing.upgradeSubscription("owner-1", undefined, 7);

		expect(res).toMatchObject({
			status: "requires_action",
			client_secret: "pi_secret",
			plan_id: 5,
		});
		expect(history.record).not.toHaveBeenCalled();
	});
});

describe("completing a pending plan change", () => {
	it("records a paid pending switch with the user as actor", async () => {
		const { billing, stripe, history } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(
			subscription({
				latest_invoice: { status: "paid" },
				pending_update: {
					subscription_items: [
						{
							id: "si_1",
							price: { id: "price_pro_y", recurring: YEAR },
							current_period_start: 1765000000,
						},
					],
				},
			}),
		);

		const res = await billing.completePendingPlanChange("owner-1", undefined);

		expect(history.record).toHaveBeenCalledWith({
			organizationId: "org-1",
			type: "cycle_switched_to_annual",
			actorId: "owner-1",
			from: { planId: "plan-pro", interval: "monthly" },
			to: { planId: "plan-pro", interval: "annually" },
			dedupeKey: "plan-change:sub_1:price_pro_y:1765000000",
		});
		expect(res).toMatchObject({ status: "applied", plan_id: 6 });
	});

	it("finds an applied upgrade after the webhook synced the plan", async () => {
		const { billing, stripe, history, prisma } = await build();
		prisma.organization.findUnique.mockResolvedValue({
			id: "org-1",
			planId: "plan-business",
			stripeSubscriptionId: "sub_1",
			plan: { id: "plan-business", serialId: 4 },
		});
		stripe.subscriptions.retrieve.mockResolvedValue(
			subscription({
				...onPrice("price_biz_m"),
				latest_invoice: {
					status: "paid",
					billing_reason: "subscription_update",
					lines: {
						data: [
							{
								amount: -1000,
								parent: { subscription_item_details: { proration: true } },
								pricing: { price_details: { price: "price_pro_m" } },
							},
							{
								amount: 2500,
								parent: { subscription_item_details: { proration: true } },
								pricing: { price_details: { price: "price_biz_m" } },
							},
						],
					},
				},
			}),
		);

		const res = await billing.completePendingPlanChange("owner-1", undefined);

		expect(history.record).toHaveBeenCalledWith({
			organizationId: "org-1",
			type: "upgraded",
			actorId: "owner-1",
			from: { planId: "plan-pro", interval: "monthly" },
			to: { planId: "plan-business", interval: "monthly" },
			dedupeKey: "plan-change:sub_1:price_biz_m:1764547200",
		});
		expect(res).toMatchObject({ status: "applied", plan_id: 7 });
	});

	it("refuses when no plan change happened", async () => {
		const { billing, stripe, history } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(
			subscription({
				latest_invoice: { status: "paid", billing_reason: "subscription_cycle" },
			}),
		);
		await expect(
			billing.completePendingPlanChange("owner-1", undefined),
		).rejects.toMatchObject({
			response: { error_code: "plan_change_not_pending" },
		});
		expect(history.record).not.toHaveBeenCalled();
	});
});

describe("switch to annual", () => {
	it("switch to annual refuses another plan's yearly id", async () => {
		const { lifecycle, stripe } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(subscription());
		await expect(
			lifecycle.switchToAnnual("owner-1", undefined, { plan_id: 8 }),
		).rejects.toMatchObject({
			status: 400,
			response: { error_code: "cycle_switch_not_allowed" },
		});
		expect(stripe.subscriptions.update).not.toHaveBeenCalled();
	});

	it("switch to annual refuses a yearly subscription", async () => {
		const { lifecycle, stripe } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(yearlyPro());
		await expect(
			lifecycle.previewSwitchToAnnual("owner-1", undefined, { plan_id: 6 }),
		).rejects.toMatchObject({
			response: { error_code: "cycle_switch_not_allowed" },
		});
		expect(stripe.invoices.createPreview).not.toHaveBeenCalled();
	});

	it("switch to annual moves to the yearly price and records the switch", async () => {
		const { lifecycle, stripe, history } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(subscription());
		stripe.subscriptions.update.mockResolvedValue(paidOn("price_pro_y", YEAR));

		const res = await lifecycle.switchToAnnual("owner-1", undefined, {
			plan_id: 6,
		});

		expect(stripe.subscriptions.update).toHaveBeenCalledWith(
			"sub_1",
			expect.objectContaining({
				items: [{ id: "si_1", price: "price_pro_y" }],
				payment_behavior: "pending_if_incomplete",
			}),
		);
		expect(history.record).toHaveBeenCalledWith(
			expect.objectContaining({
				type: "cycle_switched_to_annual",
				actorId: "owner-1",
				dedupeKey: "plan-change:sub_1:price_pro_y:1764547200",
			}),
		);
		expect(res).toMatchObject({ status: "applied", plan_id: 6 });
	});

	it("previews the yearly price", async () => {
		const { lifecycle, stripe } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(subscription());
		stripe.invoices.createPreview.mockResolvedValue({
			subtotal: 18000,
			subtotal_excluding_tax: 18000,
			total: 18000,
			total_excluding_tax: 18000,
			currency: "usd",
		});

		const res = await lifecycle.previewSwitchToAnnual("owner-1", undefined, {
			plan_id: 6,
		});

		expect(stripe.invoices.createPreview).toHaveBeenCalledWith(
			expect.objectContaining({
				subscription: "sub_1",
				subscription_details: expect.objectContaining({
					items: [{ id: "si_1", price: "price_pro_y" }],
				}),
			}),
		);
		expect(res).toEqual({
			amount_due: 18000,
			currency: "usd",
			tax_amount: 0,
			total: 18000,
		});
	});
});

describe("switch to monthly", () => {
	it("schedule switch to monthly creates a switch_to_monthly schedule", async () => {
		const { lifecycle, stripe, history } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(yearlyPro());

		const res = await lifecycle.scheduleSwitchToMonthly("owner-1", undefined, {
			plan_id: 5,
		});

		expect(stripe.subscriptionSchedules.update).toHaveBeenCalledWith(
			"sched_new",
			expect.objectContaining({
				metadata: expect.objectContaining({
					kind: "switch_to_monthly",
					targetPlanId: "plan-pro",
					targetInterval: "monthly",
				}),
			}),
		);
		const phases = stripe.subscriptionSchedules.update.mock.calls[0][1].phases;
		expect(phases[1].items).toEqual([{ price: "price_pro_m", quantity: 1 }]);
		expect(history.record).toHaveBeenCalledWith({
			organizationId: "org-1",
			type: "cycle_switch_to_monthly_scheduled",
			actorId: "owner-1",
			from: { planId: "plan-pro", interval: "annually" },
			to: { planId: "plan-pro", interval: "monthly" },
		});
		expect(res).toEqual({
			subscription_uuid: "sub_1",
			scheduled_downgrade_plan_id: 5,
			effective_at: new Date(PERIOD_END * 1000).toISOString(),
		});
	});

	it("refuses another plan's monthly id and a monthly subscription", async () => {
		const { lifecycle, stripe } = await build();
		stripe.subscriptions.retrieve.mockResolvedValueOnce(yearlyPro());
		await expect(
			lifecycle.scheduleSwitchToMonthly("owner-1", undefined, { plan_id: 3 }),
		).rejects.toMatchObject({
			response: { error_code: "cycle_switch_not_allowed" },
		});
		stripe.subscriptions.retrieve.mockResolvedValueOnce(subscription());
		await expect(
			lifecycle.scheduleSwitchToMonthly("owner-1", undefined, { plan_id: 5 }),
		).rejects.toMatchObject({
			response: { error_code: "cycle_switch_not_allowed" },
		});
		expect(stripe.subscriptionSchedules.create).not.toHaveBeenCalled();
	});

	it("preview reports the period end", async () => {
		const { lifecycle, stripe } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(yearlyPro());
		const res = await lifecycle.previewSwitchToMonthly("owner-1", undefined, {
			plan_id: 5,
		});
		expect(res).toEqual({
			effective_at: new Date(PERIOD_END * 1000).toISOString(),
		});
		expect(stripe.subscriptionSchedules.create).not.toHaveBeenCalled();
	});

	it("cancel scheduled switch releases it", async () => {
		const { lifecycle, stripe, history } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(
			subscription({
				...onPrice("price_pro_y", YEAR),
				schedule: subscriptionSchedule({
					metadata: {
						kind: "switch_to_monthly",
						targetPlanId: "plan-pro",
						targetInterval: "monthly",
					},
				}),
			}),
		);

		const res = await lifecycle.cancelScheduledSwitch("owner-1", undefined);

		expect(stripe.subscriptionSchedules.release).toHaveBeenCalledWith("sched_1");
		expect(history.record).toHaveBeenCalledWith(
			expect.objectContaining({
				type: "cycle_switch_to_monthly_cancelled",
				actorId: "owner-1",
			}),
		);
		expect(res).toEqual({
			subscription_uuid: "sub_1",
			scheduled_downgrade_plan_id: null,
		});
	});

	it("cancel scheduled switch refuses when a downgrade is scheduled", async () => {
		const { lifecycle, stripe } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(
			subscription({ schedule: subscriptionSchedule() }),
		);
		await expect(
			lifecycle.cancelScheduledSwitch("owner-1", undefined),
		).rejects.toMatchObject({
			status: 400,
			response: { error_code: "no_scheduled_change" },
		});
		expect(stripe.subscriptionSchedules.release).not.toHaveBeenCalled();
	});
});
