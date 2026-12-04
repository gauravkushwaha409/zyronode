import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import type Stripe from "stripe";
import type { Plan } from "../generated/prisma/client";
import { StripeService } from "../stripe/stripe.service";
import { BillingOrganizationService } from "./billing-organization.service";
import {
	intervalForPrice,
	type PlanInterval,
	subscriptionItem,
	subscriptionPriceId,
} from "./plan-variant";
import { SubscriptionHistoryService } from "./subscription-history.service";

export type ScheduledChangeKind = "downgrade" | "switch_to_monthly";

/**
 * The one change waiting for the end of the period: a Stripe subscription
 * schedule this app created, or a Free downgrade, which is a cancellation at
 * period end tagged with `metadata.downgradeToPlanId`.
 */
export type ScheduledChange =
	| {
			kind: ScheduledChangeKind;
			scheduleId: string;
			/** `Plan.id` of the target. */
			planId: string;
			interval: PlanInterval;
			effectiveAt: Date;
	  }
	| {
			kind: "downgrade_to_free";
			planId: string;
			interval: "monthly";
			effectiveAt: Date;
	  };

export type ReleaseReason = "replaced_by_upgrade" | "replaced";

const PENDING_SCHEDULE_STATUSES = new Set(["active", "not_started"]);

function isScheduledChangeKind(kind: unknown): kind is ScheduledChangeKind {
	return kind === "downgrade" || kind === "switch_to_monthly";
}

@Injectable()
export class SubscriptionScheduleService {
	private readonly logger = new Logger(SubscriptionScheduleService.name);

	constructor(
		private stripeService: StripeService,
		private organizations: BillingOrganizationService,
		private historyService: SubscriptionHistoryService,
	) {}

	async read(sub: Stripe.Subscription): Promise<ScheduledChange | null> {
		const freePlanId = sub.metadata?.downgradeToPlanId;
		if (sub.cancel_at_period_end && freePlanId) {
			const endsAt = sub.cancel_at ?? subscriptionItem(sub)?.current_period_end;
			if (endsAt)
				return {
					kind: "downgrade_to_free",
					planId: freePlanId,
					interval: "monthly",
					effectiveAt: new Date(endsAt * 1000),
				};
		}

		const schedule =
			typeof sub.schedule === "string"
				? await this.stripeService
						.getClient()
						.subscriptionSchedules.retrieve(sub.schedule)
				: sub.schedule;
		if (!schedule || !PENDING_SCHEDULE_STATUSES.has(schedule.status)) return null;

		const { kind, targetPlanId, targetInterval } = schedule.metadata ?? {};
		if (!isScheduledChangeKind(kind) || !targetPlanId) return null;
		if (targetInterval !== "monthly" && targetInterval !== "annually")
			return null;
		const startsAt =
			schedule.phases[1]?.start_date ?? schedule.phases[0]?.end_date;
		if (!startsAt) return null;
		return {
			kind,
			scheduleId: schedule.id,
			planId: targetPlanId,
			interval: targetInterval,
			effectiveAt: new Date(startsAt * 1000),
		};
	}

	/**
	 * Attaches a two-phase schedule: the current price until the period ends,
	 * then the target price. Stripe applies phase 2 at renewal without
	 * proration and releases the subscription afterwards. Any scheduled change
	 * must be released first: Stripe allows one schedule per subscription.
	 */
	async schedule(
		sub: Stripe.Subscription,
		kind: ScheduledChangeKind,
		target: { plan: Plan; interval: PlanInterval; priceId: string },
		organizationId: string,
	): Promise<{ effectiveAt: Date }> {
		const currentPriceId = subscriptionPriceId(sub);
		if (!currentPriceId)
			throw new BadRequestException("The subscription has no items");

		const stripe = this.stripeService.getClient();
		const created = await stripe.subscriptionSchedules.create({
			from_subscription: sub.id,
		});
		const current = created.phases[0];
		try {
			await stripe.subscriptionSchedules.update(created.id, {
				end_behavior: "release",
				metadata: {
					kind,
					organizationId,
					targetPlanId: target.plan.id,
					targetInterval: target.interval,
				},
				phases: [
					{
						items: [{ price: currentPriceId, quantity: 1 }],
						start_date: current.start_date,
						end_date: current.end_date,
					},
					{
						items: [{ price: target.priceId, quantity: 1 }],
						duration: {
							interval: target.interval === "annually" ? "year" : "month",
							interval_count: 1,
						},
						proration_behavior: "none",
					},
				],
			});
		} catch (error) {
			// An untagged schedule would block the next change: detach it.
			try {
				await stripe.subscriptionSchedules.release(created.id);
			} catch (cleanupError) {
				this.logger.error(
					`Could not release schedule ${created.id} after a failed update`,
					cleanupError instanceof Error ? cleanupError.stack : String(cleanupError),
				);
			}
			throw error;
		}
		return { effectiveAt: new Date(current.end_date * 1000) };
	}

	/** Removes the scheduled change, if any, and records who removed it. */
	async release(
		sub: Stripe.Subscription,
		organizationId: string,
		actorId: string,
		reason?: ReleaseReason,
	): Promise<ScheduledChange | null> {
		const change = await this.read(sub);
		if (!change) return null;

		const stripe = this.stripeService.getClient();
		if (change.kind === "downgrade_to_free") {
			await stripe.subscriptions.update(sub.id, {
				cancel_at_period_end: false,
				metadata: { downgradeToPlanId: "" },
			});
		} else {
			await stripe.subscriptionSchedules.release(change.scheduleId);
		}

		const currentPriceId = subscriptionPriceId(sub);
		const currentPlan = currentPriceId
			? await this.organizations.planForPrice(currentPriceId)
			: null;
		await this.historyService.record({
			organizationId,
			type:
				change.kind === "switch_to_monthly"
					? "cycle_switch_to_monthly_cancelled"
					: "downgrade_cancelled",
			actorId,
			from: currentPlan
				? {
						planId: currentPlan.id,
						interval: intervalForPrice(subscriptionItem(sub)?.price),
					}
				: null,
			to: { planId: change.planId, interval: change.interval },
			...(reason ? { metadata: { reason } } : {}),
		});
		return change;
	}
}
