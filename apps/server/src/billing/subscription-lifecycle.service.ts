import {
	BadRequestException,
	Injectable,
	UnprocessableEntityException,
} from "@nestjs/common";
import type Stripe from "stripe";
import type { Plan } from "../generated/prisma/client";
import { StripeService } from "../stripe/stripe.service";
import { BillingOrganizationService } from "./billing-organization.service";
import type { CancelSubscriptionDto } from "./dto/cancel-subscription.dto";
import type { ListHistoryQueryDto } from "./dto/list-history-query.dto";
import type { PlanTargetDto } from "./dto/plan-target.dto";
import type { ScheduleDowngradeDto } from "./dto/schedule-downgrade.dto";
import {
	intervalForPrice,
	type PlanInterval,
	planVariantId,
	subscriptionItem,
	subscriptionPriceId,
} from "./plan-variant";
import { SubscriptionHistoryService } from "./subscription-history.service";
import { SubscriptionScheduleService } from "./subscription-schedule.service";

export interface OverLimitFeature {
	feature_key: "agents";
	used_value: number;
	new_limit: number;
}

type BillingOrganization = Awaited<
	ReturnType<BillingOrganizationService["ownerOrganization"]>
>;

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

@Injectable()
export class SubscriptionLifecycleService {
	constructor(
		private organizations: BillingOrganizationService,
		private stripeService: StripeService,
		private historyService: SubscriptionHistoryService,
		private schedules: SubscriptionScheduleService,
	) {}

	async cancel(
		userId: string,
		organizationId: string | undefined,
		dto: CancelSubscriptionDto,
	) {
		const organization = await this.organizations.ownerOrganization(
			userId,
			organizationId,
		);
		const sub = await this.loadSubscription(organization);
		if (sub.cancel_at_period_end && !sub.metadata?.downgradeToPlanId)
			return {
				subscription_uuid: sub.id,
				cancel_at_period_end: true,
				current_period_end: isoDate(subscriptionItem(sub)?.current_period_end),
			};
		await this.schedules.release(sub, organization.id, userId, "replaced");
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
		const organization = await this.organizations.ownerOrganization(
			userId,
			organizationId,
		);
		const sub = await this.loadSubscription(organization);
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
		const { organization } = await this.organizations.memberOrganization(
			userId,
			organizationId,
		);
		return this.historyService.list(organization.id, query.limit, query.offset);
	}

	async previewDowngrade(
		userId: string,
		organizationId: string | undefined,
		dto: PlanTargetDto,
	) {
		const organization = await this.organizations.ownerOrganization(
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
		const organization = await this.organizations.ownerOrganization(
			userId,
			organizationId,
		);
		const sub = await this.loadSubscription(organization);
		const target = await this.downgradeTarget(organization, sub, dto.plan_id);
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

		await this.schedules.release(sub, organization.id, userId, "replaced");
		let effectiveAt: Date;
		if (target.toFree) {
			await this.stripeService.getClient().subscriptions.update(sub.id, {
				cancel_at_period_end: true,
				metadata: { downgradeToPlanId: target.plan.id },
			});
			const end = sub.cancel_at ?? subscriptionItem(sub)?.current_period_end;
			effectiveAt = new Date((end ?? 0) * 1000);
		} else {
			({ effectiveAt } = await this.schedules.schedule(
				sub,
				"downgrade",
				{ ...target, priceId: target.priceId as string },
				organization.id,
			));
		}
		await this.historyService.record({
			organizationId: organization.id,
			type: "downgrade_scheduled",
			actorId: userId,
			from: { planId: target.current.id, interval: target.currentInterval },
			to: { planId: target.plan.id, interval: target.interval },
		});
		return {
			subscription_uuid: sub.id,
			scheduled_downgrade_plan_id: planVariantId(
				target.plan.serialId,
				target.interval,
			),
			effective_at: effectiveAt.toISOString(),
			over_limit_features: [] as OverLimitFeature[],
		};
	}

	async cancelScheduledDowngrade(
		userId: string,
		organizationId: string | undefined,
	) {
		const organization = await this.organizations.ownerOrganization(
			userId,
			organizationId,
		);
		const sub = await this.loadSubscription(organization);
		const change = await this.schedules.read(sub);
		if (
			!change ||
			(change.kind !== "downgrade" && change.kind !== "downgrade_to_free")
		)
			throw new BadRequestException({
				message: "No downgrade is scheduled",
				error_code: "no_scheduled_change",
			});
		await this.schedules.release(sub, organization.id, userId);
		return { subscription_uuid: sub.id, scheduled_downgrade_plan_id: null };
	}

	/**
	 * A downgrade: a different, cheaper plan, at the subscription's own
	 * interval with a Stripe price to switch to, or Free (a cancellation).
	 */
	private async downgradeTarget(
		organization: BillingOrganization,
		sub: Stripe.Subscription,
		planId: number,
	) {
		if (sub.cancel_at_period_end && !sub.metadata?.downgradeToPlanId)
			throw downgradeNotAllowed(
				"Resume the subscription before scheduling a downgrade",
			);
		const interval = intervalForPrice(subscriptionItem(sub)?.price);
		const currentPriceId = subscriptionPriceId(sub);
		const current =
			(currentPriceId
				? await this.organizations.planForPrice(currentPriceId)
				: null) ?? organization.plan;
		const target = await this.organizations.findPlanVariant(planId);
		if (!current || !target)
			throw downgradeNotAllowed("This plan cannot be scheduled as a downgrade");
		const toFree = target.plan.slug === "free";
		// Free has no Stripe price and only a monthly variant: it is reached by
		// cancelling at period end, from either interval.
		const priceId = toFree
			? null
			: this.organizations.planPriceId(target.plan, target.interval);
		if (!toFree && !priceId)
			throw downgradeNotAllowed("This plan cannot be bought online");
		if (
			target.plan.id === current.id ||
			(!toFree && target.interval !== interval)
		)
			throw downgradeNotAllowed(
				"A downgrade must move to another plan on the same billing cycle",
			);
		if (planPrice(target.plan, interval) >= planPrice(current, interval))
			throw downgradeNotAllowed("A downgrade must move to a cheaper plan");
		return {
			plan: target.plan,
			interval: toFree ? ("monthly" as const) : interval,
			priceId,
			current,
			toFree,
			currentInterval: interval,
		};
	}

	private async overLimitFeatures(
		organizationId: string,
		plan: Plan,
	): Promise<OverLimitFeature[]> {
		if (plan.maxMembers === null) return [];
		const members = await this.organizations.memberCount(organizationId);
		return members > plan.maxMembers
			? [
					{ feature_key: "agents", used_value: members, new_limit: plan.maxMembers },
				]
			: [];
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
