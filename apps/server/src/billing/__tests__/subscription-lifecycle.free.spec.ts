import { describe, expect, it } from "vitest";
import { subscription } from "./fakes";
import { build, PERIOD_END } from "./lifecycle-harness";

const freeTagged = () =>
	subscription({
		cancel_at_period_end: true,
		metadata: { downgradeToPlanId: "plan-free" },
	});

const noPeriodEnd = () =>
	subscription({
		items: {
			data: [{ price: { id: "price_pro_m", recurring: { interval: "month" } } }],
		},
	});

describe("downgrade to Free", () => {
	it("yearly subscriber can downgrade to Free", async () => {
		const { lifecycle, stripe, history } = await build({ members: 1 });
		stripe.subscriptions.retrieve.mockResolvedValue(
			subscription({
				items: {
					data: [
						{
							current_period_end: PERIOD_END,
							price: { id: "price_pro_y", recurring: { interval: "year" } },
						},
					],
				},
			}),
		);
		const res = await lifecycle.scheduleDowngrade("owner-1", undefined, {
			plan_id: 1,
		});
		expect(stripe.subscriptions.update).toHaveBeenCalledWith("sub_1", {
			cancel_at_period_end: true,
			metadata: { downgradeToPlanId: "plan-free" },
		});
		expect(stripe.subscriptionSchedules.create).not.toHaveBeenCalled();
		expect(history.record).toHaveBeenCalledWith(
			expect.objectContaining({
				type: "downgrade_scheduled",
				to: { planId: "plan-free", interval: "monthly" },
			}),
		);
		expect(res.scheduled_downgrade_plan_id).toBe(1);
		expect(res.effective_at).toBe(new Date(PERIOD_END * 1000).toISOString());
	});

	it("re-targeting a Free downgrade to Free changes nothing", async () => {
		const { lifecycle, stripe, history } = await build({ members: 1 });
		stripe.subscriptions.retrieve.mockResolvedValue(freeTagged());
		const res = await lifecycle.scheduleDowngrade("owner-1", undefined, {
			plan_id: 1,
		});
		expect(stripe.subscriptions.update).not.toHaveBeenCalled();
		expect(stripe.subscriptionSchedules.create).not.toHaveBeenCalled();
		expect(history.record).not.toHaveBeenCalled();
		expect(res).toEqual({
			subscription_uuid: "sub_1",
			scheduled_downgrade_plan_id: 1,
			effective_at: new Date(PERIOD_END * 1000).toISOString(),
			over_limit_features: [],
		});
	});

	it("Free downgrade still applies the over-limit check", async () => {
		const { lifecycle, stripe } = await build({ members: 3 });
		stripe.subscriptions.retrieve.mockResolvedValue(subscription());
		await expect(
			lifecycle.scheduleDowngrade("owner-1", undefined, { plan_id: 1 }),
		).rejects.toMatchObject({ status: 422 });
		expect(stripe.subscriptions.update).not.toHaveBeenCalled();
	});

	it("current shows a Free downgrade, not a cancellation", async () => {
		const { billing, stripe } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(freeTagged());
		const res = await billing.getCurrentSubscription("owner-1", undefined);
		expect(res).toMatchObject({
			cancel_at_period_end: false,
			auto_renew: false,
			scheduled_downgrade_plan_id: 1,
		});
	});

	it("resume refuses a Free downgrade", async () => {
		const { lifecycle, stripe } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(freeTagged());
		await expect(lifecycle.resume("owner-1", undefined)).rejects.toMatchObject({
			response: { error_code: "no_cancellation_scheduled" },
		});
	});

	it("cancel turns a Free downgrade into a plain cancellation", async () => {
		const { lifecycle, stripe } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(freeTagged());
		stripe.subscriptions.update.mockResolvedValue(subscription());
		await lifecycle.cancel("owner-1", undefined, {});
		expect(stripe.subscriptions.update).toHaveBeenLastCalledWith("sub_1", {
			cancel_at_period_end: true,
			metadata: { downgradeToPlanId: "" },
		});
	});

	it("cancelling the Free downgrade clears both flags", async () => {
		const { lifecycle, stripe } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(freeTagged());
		const res = await lifecycle.cancelScheduledDowngrade("owner-1", undefined);
		expect(stripe.subscriptions.update).toHaveBeenCalledWith("sub_1", {
			cancel_at_period_end: false,
			metadata: { downgradeToPlanId: "" },
		});
		expect(res.scheduled_downgrade_plan_id).toBeNull();
	});

	it("a Free-tagged subscription can be re-targeted to a paid plan", async () => {
		const { lifecycle, stripe } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(freeTagged());
		await lifecycle.scheduleDowngrade("owner-1", undefined, { plan_id: 3 });
		expect(stripe.subscriptions.update).toHaveBeenCalledWith("sub_1", {
			cancel_at_period_end: false,
			metadata: { downgradeToPlanId: "" },
		});
		expect(stripe.subscriptionSchedules.create).toHaveBeenCalled();
	});

	it("Free downgrade without a Stripe period end uses the workspace's", async () => {
		const { lifecycle, stripe } = await build({ members: 1 });
		stripe.subscriptions.retrieve.mockResolvedValue(noPeriodEnd());
		const res = await lifecycle.scheduleDowngrade("owner-1", undefined, {
			plan_id: 1,
		});
		expect(res.effective_at).toBe(new Date(PERIOD_END * 1000).toISOString());
	});

	it("Free downgrade reports no date when no period end is known", async () => {
		const { lifecycle, stripe, prisma } = await build({ members: 1 });
		prisma.organization.findUnique.mockResolvedValue({
			id: "org-1",
			stripeSubscriptionId: "sub_1",
			subscriptionPeriodEnd: null,
			plan: null,
		});
		stripe.subscriptions.retrieve.mockResolvedValue(noPeriodEnd());
		const res = await lifecycle.scheduleDowngrade("owner-1", undefined, {
			plan_id: 1,
		});
		expect(res.effective_at).toBeNull();
	});
});
