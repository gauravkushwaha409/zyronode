import { describe, expect, it } from "vitest";
import { build, PERIOD_END } from "./lifecycle-harness";
import { LAST_PHASE, subscription, subscriptionSchedule } from "./fakes";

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

	it("a downgrade during the last phase releases the applied schedule silently, then creates", async () => {
		const { lifecycle, stripe, history } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(
			subscription({
				schedule: subscriptionSchedule({
					id: "sched_old",
					...LAST_PHASE,
					metadata: {
						kind: "switch_to_monthly",
						organizationId: "org-1",
						targetPlanId: "plan-pro",
						targetInterval: "monthly",
					},
				}),
			}),
		);

		await lifecycle.scheduleDowngrade("owner-1", undefined, { plan_id: 3 });

		expect(stripe.subscriptionSchedules.release).toHaveBeenCalledTimes(1);
		expect(stripe.subscriptionSchedules.release).toHaveBeenCalledWith(
			"sched_old",
		);
		expect(
			stripe.subscriptionSchedules.release.mock.invocationCallOrder[0],
		).toBeLessThan(
			stripe.subscriptionSchedules.create.mock.invocationCallOrder[0],
		);
		expect(history.record.mock.calls.map(([row]) => row.type)).toEqual([
			"downgrade_scheduled",
		]);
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
		expect(stripe.subscriptionSchedules.release).not.toHaveBeenCalled();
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

	it("a cancelling subscription gets the resume message for any target", async () => {
		const { lifecycle, stripe } = await build();
		stripe.subscriptions.retrieve.mockResolvedValue(
			subscription({ cancel_at_period_end: true }),
		);
		for (const plan_id of [1, 3, 7]) {
			await expect(
				lifecycle.scheduleDowngrade("owner-1", undefined, { plan_id }),
			).rejects.toMatchObject({
				response: {
					message: "Resume the subscription before scheduling a downgrade",
					error_code: "downgrade_not_allowed",
				},
			});
		}
	});

	it("a member cannot schedule a downgrade", async () => {
		const { lifecycle, stripe, prisma } = await build();
		prisma.organizationMember.findUnique.mockResolvedValue({
			roleId: "role-member",
		});
		stripe.subscriptions.retrieve.mockResolvedValue(subscription());
		await expect(
			lifecycle.scheduleDowngrade("member-1", undefined, { plan_id: 3 }),
		).rejects.toMatchObject({
			response: { error_code: "BILLING_MANAGE_REQUIRED" },
		});
		expect(stripe.subscriptions.update).not.toHaveBeenCalled();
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
