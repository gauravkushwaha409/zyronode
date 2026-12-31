import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import type Stripe from "stripe";
import { Plan } from "@/generated/prisma/client";
import { StripeService } from "@/infrastructure/stripe/stripe.service";
import {
	intervalForPrice,
	type PlanInterval,
	subscriptionItem,
	subscriptionPriceId,
} from "@/modules/billing/plan-variant";
import { SubscriptionHistoryService } from "@/modules/billing/subscription-history.service";
import { BillingOrganizationService } from "./billing-organization.service";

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

/** The change a schedule this app created and tagged is waiting to apply. */
function taggedTarget(schedule: Stripe.SubscriptionSchedule): {
	kind: ScheduledChangeKind;
	targetPlanId: string;
	targetInterval: PlanInterval;
} | null {
	if (!PENDING_SCHEDULE_STATUSES.has(schedule.status)) return null;
	const { kind, targetPlanId, targetInterval } = schedule.metadata ?? {};
	if (!isScheduledChangeKind(kind) || !targetPlanId) return null;
	if (targetInterval !== "monthly" && targetInterval !== "annually") return null;
	return { kind, targetPlanId, targetInterval };
}

type PhaseDiscountParam =
	Stripe.SubscriptionScheduleUpdateParams.Phase.Discount;

function idOf(ref: string | { id: string } | null | undefined) {
	return typeof ref === "string" ? ref : ref?.id;
}

/**
 * A phase's discounts as update params. Stripe replaces a phase's params on
 * update, so the discounts `from_subscription` copied in must be sent back.
 * An existing discount is reused (keeping its remaining duration) before a
 * promotion code or coupon would create a new one.
 */
function discountParams(
	phase: Stripe.SubscriptionSchedule.Phase,
): PhaseDiscountParam[] {
	return (phase.discounts ?? []).flatMap((d): PhaseDiscountParam[] => {
		const discount = idOf(d.discount);
		if (discount) return [{ discount }];
		const promotionCode = idOf(d.promotion_code);
		if (promotionCode) return [{ promotion_code: promotionCode }];
		const coupon = idOf(d.coupon);
		return coupon ? [{ coupon }] : [];
	});
}

/**
 * Whether the schedule has entered its last phase: the change has applied.
 * Stripe releases the schedule only when that phase ends, a whole month or
 * year later, so until then it still looks active.
 */
function inLastPhase(schedule: Stripe.SubscriptionSchedule) {
	const last = schedule.phases[1];
	const current = schedule.current_phase;
	return Boolean(last && current && current.start_date >= last.start_date);
}

@Injectable()
export class SubscriptionScheduleService {
	private readonly logger = new Logger(SubscriptionScheduleService.name);
	/** Subscriptions whose applied schedule this service already released. */
	private readonly detached = new WeakSet<Stripe.Subscription>();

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

		const schedule = await this.loadSchedule(sub);
		const target = schedule ? taggedTarget(schedule) : null;
		if (!schedule || !target || inLastPhase(schedule)) return null;
		const startsAt =
			schedule.phases[1]?.start_date ?? schedule.phases[0]?.end_date;
		if (!startsAt) return null;
		return {
			kind: target.kind,
			scheduleId: schedule.id,
			planId: target.targetPlanId,
			interval: target.targetInterval,
			effectiveAt: new Date(startsAt * 1000),
		};
	}

	/**
	 * Releases a schedule of ours whose change has already applied (it is in
	 * its last phase). Nothing is cancelled, so no history row is written. A
	 * schedule left attached would make Stripe refuse `cancel_at_period_end`
	 * and a new `from_subscription` schedule. Returns whether one was released.
	 */
	async detachApplied(sub: Stripe.Subscription): Promise<boolean> {
		if (this.detached.has(sub)) return false;
		const schedule = await this.loadSchedule(sub);
		if (!schedule || !taggedTarget(schedule) || !inLastPhase(schedule))
			return false;
		await this.stripeService
			.getClient()
			.subscriptionSchedules.release(schedule.id);
		this.detached.add(sub);
		return true;
	}

	private async loadSchedule(
		sub: Stripe.Subscription,
	): Promise<Stripe.SubscriptionSchedule | null> {
		if (!sub.schedule) return null;
		return typeof sub.schedule === "string"
			? this.stripeService.getClient().subscriptionSchedules.retrieve(sub.schedule)
			: sub.schedule;
	}

	/**
	 * Attaches a two-phase schedule: the current price until the period ends,
	 * then the target price. Stripe applies phase 2 at renewal without
	 * proration and releases the subscription afterwards. Any scheduled change
	 * must be released first: Stripe allows one schedule per subscription. A
	 * schedule whose change already applied is released here, silently.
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

		await this.detachApplied(sub);
		const stripe = this.stripeService.getClient();
		const created = await stripe.subscriptionSchedules.create({
			from_subscription: sub.id,
		});
		const current = created.phases[0];
		const currentItem = current.items?.[0];
		const quantity = currentItem?.quantity ?? 1;
		const taxRates = (currentItem?.tax_rates ?? []).map((rate) => rate.id);
		const discounts = discountParams(current);
		const keptDiscounts = discounts.length ? { discounts } : {};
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
						items: [
							{
								price: currentPriceId,
								quantity,
								...(taxRates.length ? { tax_rates: taxRates } : {}),
							},
						],
						...keptDiscounts,
						start_date: current.start_date,
						end_date: current.end_date,
					},
					{
						items: [{ price: target.priceId, quantity }],
						...keptDiscounts,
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

	/**
	 * Removes the scheduled change, if any, and records who removed it. A
	 * schedule whose change already applied is only detached: nothing was
	 * cancelled, so it writes no row and returns null.
	 */
	async release(
		sub: Stripe.Subscription,
		organizationId: string,
		actorId: string,
		reason?: ReleaseReason,
	): Promise<ScheduledChange | null> {
		if (await this.detachApplied(sub)) return null;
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
			? await this.organizations.findPlanByStripePriceId(currentPriceId)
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
