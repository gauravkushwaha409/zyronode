import { BadRequestException, Injectable } from "@nestjs/common";
import type Stripe from "stripe";
import { StripeService } from "../stripe/stripe.service";
import { BillingOrganizationService } from "./billing-organization.service";
import type { CancelSubscriptionDto } from "./dto/cancel-subscription.dto";
import type { ListHistoryQueryDto } from "./dto/list-history-query.dto";
import { subscriptionItem } from "./plan-variant";
import { SubscriptionHistoryService } from "./subscription-history.service";

@Injectable()
export class SubscriptionLifecycleService {
	constructor(
		private organizations: BillingOrganizationService,
		private stripeService: StripeService,
		private events: SubscriptionHistoryService,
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
		const updated = await this.stripeService.getClient().subscriptions.update(
			sub.id,
			{
				cancel_at_period_end: true,
				metadata: { downgradeToPlanId: "" },
			},
		);
		await this.events.record({
			organizationId: organization.id,
			type: "cancellation_scheduled",
			actorId: userId,
			metadata: {
				reasons: dto.reasons ?? [],
				other_text: dto.other_text ?? null,
			},
		});
		const periodEnd = subscriptionItem(updated)?.current_period_end;
		return {
			subscription_uuid: sub.id,
			cancel_at_period_end: true,
			current_period_end: periodEnd
				? new Date(periodEnd * 1000).toISOString()
				: null,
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
		await this.events.record({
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
		return this.events.list(organization.id, query.limit, query.offset);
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
