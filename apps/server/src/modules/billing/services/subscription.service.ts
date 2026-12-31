import {
	BadRequestException,
	Injectable,
	UnprocessableEntityException,
} from "@nestjs/common";
import Stripe from "stripe";
import { Plan } from "@/generated/prisma/client";
import { StripeService } from "@/infrastructure/stripe/stripe.service";
import type { CancelSubscriptionDto } from "@/modules/billing/dto/cancel-subscription.dto";
import type { ListHistoryQueryDto } from "@/modules/billing/dto/list-history-query.dto";
import { PlanTargetDto } from "@/modules/billing/dto/plan-target.dto";
import { ScheduleDowngradeDto } from "@/modules/billing/dto/schedule-downgrade.dto";
import {
	intervalForPrice,
	type PlanInterval,
	planVariantId,
	subscriptionItem,
	subscriptionPriceId,
} from "@/modules/billing/plan-variant";
import { SubscriptionHistoryService } from "@/modules/billing/subscription-history.service";
import {
	notScheduledReason,
	toUpcomingInvoice,
} from "@/modules/billing/upcoming-invoice.mapper";
import { BillingService, type PlanChangeTarget } from "./billing.service";
import { BillingOrganizationService } from "./billing-organization.service";
import { SubscriptionScheduleService } from "./subscription-schedule.service";

export interface OverLimitFeature {
	feature_key: "agents";
	used_value: number;
	new_limit: number;
}

type BillingOrganization = Awaited<
	ReturnType<BillingOrganizationService["getOwnerOrganization"]>
>;

/** A downgrade either cancels into Free or schedules a cheaper paid price. */
type DowngradeTarget = {
	current: Plan;
	currentInterval: PlanInterval;
} & (
	| { toFree: true; plan: Plan; interval: "monthly" }
	| { toFree: false; plan: Plan; interval: PlanInterval; priceId: string }
);

function isoDate(seconds: number | null | undefined) {
	return seconds ? new Date(seconds * 1000).toISOString() : null;
}

function planPrice(plan: Plan, interval: PlanInterval) {
	return interval === "annually" ? plan.annualPrice : plan.monthlyPrice;
}

function downgradeNotAllowed(message: string) {
	return new BadRequestException({
		message,
		error_code: "downgrade_not_allowed",
	});
}

/** Stripe statuses a subscription never leaves. */
const ENDED_STATUSES = new Set(["canceled", "incomplete_expired"]);

function cycleSwitchNotAllowed(message: string) {
	return new BadRequestException({
		message,
		error_code: "cycle_switch_not_allowed",
	});
}

@Injectable()
export class SubscriptionService {
	constructor(
		private billingOrganizationService: BillingOrganizationService,
		private stripeService: StripeService,
		private historyService: SubscriptionHistoryService,
		private subscriptionScheduleService: SubscriptionScheduleService,
		private billingService: BillingService,
	) {}

	async cancel(
		userId: string,
		organizationId: string | undefined,
		dto: CancelSubscriptionDto,
	) {
		const organization =
			await this.billingOrganizationService.getOwnerOrganization(
				userId,
				organizationId,
			);
		const sub = await this.loadLiveSubscription(organization);
		if (sub.cancel_at_period_end && !sub.metadata?.downgradeToPlanId)
			return {
				subscription_uuid: sub.id,
				cancel_at_period_end: true,
				current_period_end: isoDate(subscriptionItem(sub)?.current_period_end),
			};
		await this.subscriptionScheduleService.release(
			sub,
			organization.id,
			userId,
			"replaced",
		);
		const updated = await this.stripeService
			.getClient()
			.subscriptions.update(sub.id, {
				cancel_at_period_end: true,
				metadata: { downgradeToPlanId: "" },
			});
		await this.historyService.record({
			organizationId: organization.id,
			type: "cancellation_scheduled",
			actorId: userId,
			metadata: {
				reasons: dto.reasons ?? [],
				other_text: dto.other_text ?? null,
			},
		});
		return {
			subscription_uuid: sub.id,
			cancel_at_period_end: true,
			current_period_end: isoDate(subscriptionItem(updated)?.current_period_end),
		};
	}

	async resume(userId: string, organizationId: string | undefined) {
		const organization =
			await this.billingOrganizationService.getOwnerOrganization(
				userId,
				organizationId,
			);
		const sub = await this.loadLiveSubscription(organization);
		if (!sub.cancel_at_period_end || sub.metadata?.downgradeToPlanId)
			throw new BadRequestException({
				message: "No cancellation is scheduled",
				error_code: "no_cancellation_scheduled",
			});
		await this.stripeService
			.getClient()
			.subscriptions.update(sub.id, { cancel_at_period_end: false });
		await this.historyService.record({
			organizationId: organization.id,
			type: "resumed",
			actorId: userId,
		});
		return {
			subscription_uuid: sub.id,
			cancel_at_period_end: false,
			auto_renew: true,
		};
	}

	async history(
		userId: string,
		organizationId: string | undefined,
		query: ListHistoryQueryDto,
	) {
		const { organization } =
			await this.billingOrganizationService.getMemberOrganization(
				userId,
				organizationId,
			);
		return this.historyService.list(organization.id, query.limit, query.offset);
	}

	async upcomingInvoice(userId: string, organizationId: string | undefined) {
		const { organization } =
			await this.billingOrganizationService.getMemberOrganization(
				userId,
				organizationId,
			);
		if (!organization.stripeSubscriptionId)
			return {
				scheduled: false as const,
				reason: "no_paid_subscription" as const,
				ends_at: null,
			};
		const sub = await this.loadSubscription(organization);
		const change = await this.subscriptionScheduleService.read(sub);
		const none = notScheduledReason(organization, sub, change);
		if (none) return { scheduled: false as const, ...none };

		let preview: Stripe.Invoice;
		try {
			preview = await this.stripeService.getClient().invoices.createPreview({
				subscription: sub.id,
				expand: ["total_discount_amounts.discount"],
			});
		} catch (error) {
			if (
				error instanceof Stripe.errors.StripeInvalidRequestError &&
				error.code === "invoice_upcoming_none"
			)
				return {
					scheduled: false as const,
					reason: "ended" as const,
					ends_at: isoDate(
						sub.cancel_at ?? subscriptionItem(sub)?.current_period_end,
					),
				};
			throw error;
		}
		let scheduledChange: { plan_name: string; effective_at: string } | null =
			null;
		if (change && change.kind !== "downgrade_to_free") {
			const target = await this.billingOrganizationService.resolvePlanVariant(
				change.planId,
			);
			if (target)
				scheduledChange = {
					plan_name: target.plan.name,
					effective_at: change.effectiveAt.toISOString(),
				};
		}
		return toUpcomingInvoice(
			preview,
			intervalForPrice(subscriptionItem(sub)?.price),
			scheduledChange,
		);
	}

	async previewDowngrade(
		userId: string,
		organizationId: string | undefined,
		dto: PlanTargetDto,
	) {
		const organization =
			await this.billingOrganizationService.getOwnerOrganization(
				userId,
				organizationId,
			);
		const sub = await this.loadSubscription(organization);
		const target = await this.downgradeTarget(organization, sub, dto.plan_id);
		return {
			effective_at: isoDate(subscriptionItem(sub)?.current_period_end),
			over_limit_features: await this.overLimitFeatures(
				organization.id,
				target.plan,
			),
			deletion_impact: null,
		};
	}

	async scheduleDowngrade(
		userId: string,
		organizationId: string | undefined,
		dto: ScheduleDowngradeDto,
	) {
		const organization =
			await this.billingOrganizationService.getOwnerOrganization(
				userId,
				organizationId,
			);
		const sub = await this.loadSubscription(organization);
		const target = await this.downgradeTarget(organization, sub, dto.plan_id);
		const response = (effectiveAt: string | null) => ({
			subscription_uuid: sub.id,
			scheduled_downgrade_plan_id: planVariantId(
				target.plan.serialId,
				target.interval,
			),
			effective_at: effectiveAt,
			over_limit_features: [] as OverLimitFeature[],
		});
		// Already tagged for this Free plan: nothing to change or record.
		if (
			target.toFree &&
			sub.cancel_at_period_end &&
			sub.metadata?.downgradeToPlanId === target.plan.id
		)
			return response(this.freeDowngradeEffectiveAt(organization, sub));

		const overLimit = await this.overLimitFeatures(organization.id, target.plan);
		if (overLimit.length)
			throw new UnprocessableEntityException({
				message: "The workspace uses more than the new plan allows",
				error_code: "downgrade_over_limit",
				errors: {
					code: "downgrade_over_limit",
					over_limit_features: overLimit,
				},
			});

		await this.subscriptionScheduleService.release(
			sub,
			organization.id,
			userId,
			"replaced",
		);
		let effectiveAt: string | null;
		if (target.toFree) {
			await this.stripeService.getClient().subscriptions.update(sub.id, {
				cancel_at_period_end: true,
				metadata: { downgradeToPlanId: target.plan.id },
			});
			effectiveAt = this.freeDowngradeEffectiveAt(organization, sub);
		} else {
			const scheduled = await this.subscriptionScheduleService.schedule(
				sub,
				"downgrade",
				{
					plan: target.plan,
					interval: target.interval,
					priceId: target.priceId,
				},
				organization.id,
			);
			effectiveAt = scheduled.effectiveAt.toISOString();
		}
		await this.historyService.record({
			organizationId: organization.id,
			type: "downgrade_scheduled",
			actorId: userId,
			from: { planId: target.current.id, interval: target.currentInterval },
			to: { planId: target.plan.id, interval: target.interval },
		});
		return response(effectiveAt);
	}

	/** When a Free downgrade (a cancellation at period end) takes effect. */
	private freeDowngradeEffectiveAt(
		organization: BillingOrganization,
		sub: Stripe.Subscription,
	) {
		return (
			isoDate(sub.cancel_at ?? subscriptionItem(sub)?.current_period_end) ??
			organization.subscriptionPeriodEnd?.toISOString() ??
			null
		);
	}

	async cancelScheduledDowngrade(
		userId: string,
		organizationId: string | undefined,
	) {
		const organization =
			await this.billingOrganizationService.getOwnerOrganization(
				userId,
				organizationId,
			);
		const sub = await this.loadSubscription(organization);
		const change = await this.subscriptionScheduleService.read(sub);
		if (
			!change ||
			(change.kind !== "downgrade" && change.kind !== "downgrade_to_free")
		)
			throw new BadRequestException({
				message: "No downgrade is scheduled",
				error_code: "no_scheduled_change",
			});
		await this.subscriptionScheduleService.release(sub, organization.id, userId);
		return { subscription_uuid: sub.id, scheduled_downgrade_plan_id: null };
	}

	/**
	 * A downgrade: a different, cheaper plan, at the subscription's own
	 * interval with a Stripe price to switch to, or Free (a cancellation).
	 */
	private async downgradeTarget(
		organization: BillingOrganization,
		sub: Stripe.Subscription,
		planId: string | number,
	): Promise<DowngradeTarget> {
		if (sub.cancel_at_period_end && !sub.metadata?.downgradeToPlanId)
			throw downgradeNotAllowed(
				"Resume the subscription before scheduling a downgrade",
			);
		const { current, interval } = await this.currentPlan(organization, sub);
		const target =
			await this.billingOrganizationService.resolvePlanVariant(planId);
		if (!current || !target)
			throw downgradeNotAllowed("This plan cannot be scheduled as a downgrade");
		const sameCycleOnly = () =>
			downgradeNotAllowed(
				"A downgrade must move to another plan on the same billing cycle",
			);

		let result: DowngradeTarget;
		if (target.plan.name === "Free") {
			// Free has no Stripe price and only a monthly variant: it is reached
			// by cancelling at period end, from either interval.
			result = {
				toFree: true,
				plan: target.plan,
				interval: "monthly",
				current,
				currentInterval: interval,
			};
		} else {
			const priceId = this.billingOrganizationService.getStripePriceIdForPlan(
				target.plan,
				target.interval,
			);
			if (!priceId) throw downgradeNotAllowed("This plan cannot be bought online");
			if (target.interval !== interval) throw sameCycleOnly();
			result = {
				toFree: false,
				plan: target.plan,
				interval,
				priceId,
				current,
				currentInterval: interval,
			};
		}
		if (target.plan.id === current.id) throw sameCycleOnly();
		if (planPrice(target.plan, interval) >= planPrice(current, interval))
			throw downgradeNotAllowed("A downgrade must move to a cheaper plan");
		return result;
	}

	async previewSwitchToAnnual(
		userId: string,
		organizationId: string | undefined,
		dto: PlanTargetDto,
	) {
		const target = await this.annualTarget(userId, organizationId, dto.plan_id);
		return this.billingService.previewPlanChange(
			userId,
			organizationId,
			target,
			"cycle_switched_to_annual",
		);
	}

	/** The upgrade path: charged now, resumes or replaces pending changes. */
	async switchToAnnual(
		userId: string,
		organizationId: string | undefined,
		dto: PlanTargetDto,
	) {
		const target = await this.annualTarget(userId, organizationId, dto.plan_id);
		return this.billingService.applyPlanChange(
			userId,
			organizationId,
			target,
			"cycle_switched_to_annual",
		);
	}

	async previewSwitchToMonthly(
		userId: string,
		organizationId: string | undefined,
		dto: PlanTargetDto,
	) {
		const organization =
			await this.billingOrganizationService.getOwnerOrganization(
				userId,
				organizationId,
			);
		const sub = await this.loadSubscription(organization);
		await this.monthlyTarget(organization, sub, dto.plan_id);
		return { effective_at: isoDate(subscriptionItem(sub)?.current_period_end) };
	}

	async scheduleSwitchToMonthly(
		userId: string,
		organizationId: string | undefined,
		dto: PlanTargetDto,
	) {
		const organization =
			await this.billingOrganizationService.getOwnerOrganization(
				userId,
				organizationId,
			);
		const sub = await this.loadSubscription(organization);
		const target = await this.monthlyTarget(organization, sub, dto.plan_id);

		await this.subscriptionScheduleService.release(
			sub,
			organization.id,
			userId,
			"replaced",
		);
		const { effectiveAt } = await this.subscriptionScheduleService.schedule(
			sub,
			"switch_to_monthly",
			target,
			organization.id,
		);
		await this.historyService.record({
			organizationId: organization.id,
			type: "cycle_switch_to_monthly_scheduled",
			actorId: userId,
			from: { planId: target.plan.id, interval: "annually" },
			to: { planId: target.plan.id, interval: "monthly" },
		});
		return {
			subscription_uuid: sub.id,
			scheduled_downgrade_plan_id: planVariantId(target.plan.serialId, "monthly"),
			effective_at: effectiveAt.toISOString(),
		};
	}

	async cancelScheduledSwitch(
		userId: string,
		organizationId: string | undefined,
	) {
		const organization =
			await this.billingOrganizationService.getOwnerOrganization(
				userId,
				organizationId,
			);
		const sub = await this.loadSubscription(organization);
		const change = await this.subscriptionScheduleService.read(sub);
		if (change?.kind !== "switch_to_monthly")
			throw new BadRequestException({
				message: "No switch to monthly billing is scheduled",
				error_code: "no_scheduled_change",
			});
		await this.subscriptionScheduleService.release(sub, organization.id, userId);
		return { subscription_uuid: sub.id, scheduled_downgrade_plan_id: null };
	}

	/** The current plan's yearly variant, from a monthly subscription. */
	private async annualTarget(
		userId: string,
		organizationId: string | undefined,
		planId: string | number,
	): Promise<PlanChangeTarget> {
		const organization =
			await this.billingOrganizationService.getOwnerOrganization(
				userId,
				organizationId,
			);
		const sub = await this.loadSubscription(organization);
		const { current, interval } = await this.currentPlan(organization, sub);
		const target =
			await this.billingOrganizationService.resolvePlanVariant(planId);
		if (
			!current ||
			!target ||
			target.plan.id !== current.id ||
			target.interval !== "annually" ||
			interval !== "monthly"
		)
			throw cycleSwitchNotAllowed(
				"Only a monthly subscription can switch to its plan's yearly price",
			);
		return target;
	}

	/** The current plan's monthly variant, from a yearly subscription. */
	private async monthlyTarget(
		organization: BillingOrganization,
		sub: Stripe.Subscription,
		planId: string | number,
	) {
		if (sub.cancel_at_period_end && !sub.metadata?.downgradeToPlanId)
			throw cycleSwitchNotAllowed(
				"Resume the subscription before switching to monthly billing",
			);
		const { current, interval } = await this.currentPlan(organization, sub);
		const target =
			await this.billingOrganizationService.resolvePlanVariant(planId);
		const priceId = target
			? this.billingOrganizationService.getStripePriceIdForPlan(
					target.plan,
					"monthly",
				)
			: null;
		if (
			!current ||
			!target ||
			!priceId ||
			target.plan.id !== current.id ||
			target.interval !== "monthly" ||
			interval !== "annually"
		)
			throw cycleSwitchNotAllowed(
				"Only a yearly subscription can switch to its plan's monthly price",
			);
		return { plan: target.plan, interval: "monthly" as const, priceId };
	}

	/** The plan the subscription's price sells, else the stored plan. */
	private async currentPlan(
		organization: BillingOrganization,
		sub: Stripe.Subscription,
	) {
		const currentPriceId = subscriptionPriceId(sub);
		const current =
			(currentPriceId
				? await this.billingOrganizationService.findPlanByStripePriceId(
						currentPriceId,
					)
				: null) ?? organization.plan;
		return { current, interval: intervalForPrice(subscriptionItem(sub)?.price) };
	}

	private async overLimitFeatures(
		organizationId: string,
		plan: Plan,
	): Promise<OverLimitFeature[]> {
		if (plan.maxMembers === null) return [];
		const members =
			await this.billingOrganizationService.getOrganizationMemberCount(
				organizationId,
			);
		return members > plan.maxMembers
			? [
					{ feature_key: "agents", used_value: members, new_limit: plan.maxMembers },
				]
			: [];
	}

	/** The subscription, refused once it has ended: Stripe would reject it. */
	private async loadLiveSubscription(organization: {
		stripeSubscriptionId: string | null;
	}): Promise<Stripe.Subscription> {
		const sub = await this.loadSubscription(organization);
		if (ENDED_STATUSES.has(sub.status))
			throw new BadRequestException({
				message: "This workspace has no subscription",
				error_code: "subscription_not_found",
			});
		return sub;
	}

	private async loadSubscription(organization: {
		stripeSubscriptionId: string | null;
	}): Promise<Stripe.Subscription> {
		if (!organization.stripeSubscriptionId)
			throw new BadRequestException({
				message: "This workspace has no subscription",
				error_code: "subscription_not_found",
			});
		return this.stripeService
			.getClient()
			.subscriptions.retrieve(organization.stripeSubscriptionId, {
				expand: ["items.data.price", "schedule"],
			});
	}
}
