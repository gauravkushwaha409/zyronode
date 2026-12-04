import { ForbiddenException, Injectable, Logger } from "@nestjs/common";
import type Stripe from "stripe";
import type { Plan } from "../generated/prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { RedisKey } from "../redis/redis.keys";
import { RedisService } from "../redis/redis.service";
import { StripeService } from "../stripe/stripe.service";
import { BillingOrganizationService } from "./billing-organization.service";
import {
	intervalForPrice,
	type PlanInterval,
	STRIPE_STATUS_MAP,
	subscriptionItem,
} from "./plan-variant";
import {
	eventKey,
	type PlanRef,
	planChangeKey,
	type SubscriptionEventType,
	SubscriptionHistoryService,
} from "./subscription-history.service";

type StripePrice = Stripe.Price | string | null | undefined;

interface PricedPlan {
	plan: Plan;
	interval: PlanInterval;
}

function priceIdOf(price: StripePrice) {
	return typeof price === "string" ? price : price?.id;
}

function planRef(priced: PricedPlan): PlanRef {
	return { planId: priced.plan.id, interval: priced.interval };
}

function priceAt(priced: PricedPlan) {
	return priced.interval === "annually"
		? priced.plan.annualPrice
		: priced.plan.monthlyPrice;
}

function planChangeType(
	from: PricedPlan,
	to: PricedPlan,
): SubscriptionEventType {
	if (from.plan.id === to.plan.id) {
		if (from.interval === "annually" && to.interval === "monthly")
			return "cycle_switch_to_monthly_applied";
		if (from.interval === "monthly" && to.interval === "annually")
			return "cycle_switched_to_annual";
		return "upgraded";
	}
	return priceAt(to) < priceAt(from) ? "downgrade_applied" : "upgraded";
}

/** Status transitions worth a history row, from Stripe's raw status names. */
function statusChangeType(
	previous: string | undefined,
	current: string,
): SubscriptionEventType | null {
	if (!previous || previous === current) return null;
	if (current === "past_due") return "past_due";
	if (previous === "past_due" && current === "active") return "recovered";
	if (current === "paused") return "suspended";
	return null;
}

@Injectable()
export class BillingSyncService {
	private readonly logger = new Logger(BillingSyncService.name);
	constructor(
		private prisma: PrismaService,
		private redis: RedisService,
		private stripeService: StripeService,
		private organizations: BillingOrganizationService,
		private history: SubscriptionHistoryService,
	) {}

	/** The plan and interval a Stripe price sells, if it is one of ours. */
	private async pricedPlan(price: StripePrice): Promise<PricedPlan | null> {
		const priceId = priceIdOf(price);
		const plan = priceId ? await this.organizations.planForPrice(priceId) : null;
		if (!plan) return null;
		const interval =
			typeof price !== "string" && price?.recurring
				? intervalForPrice(price)
				: plan.stripeAnnualPriceId === priceId
					? "annually"
					: "monthly";
		return { plan, interval };
	}

	private async planForSubscription(
		subscription: Stripe.Subscription,
		usePending = false,
	): Promise<Plan | null> {
		const item = usePending
			? (subscription.pending_update?.subscription_items?.[0] ??
				subscription.items.data[0])
			: subscription.items.data[0];
		const price = item?.price;
		const priceId = typeof price === "string" ? price : price?.id;
		if (!priceId) return null;
		return this.organizations.planForPrice(priceId);
	}

	private async organizationForSubscription(subscription: Stripe.Subscription) {
		const bySubscription = await this.prisma.organization.findFirst({
			where: { stripeSubscriptionId: subscription.id },
		});
		if (bySubscription) return bySubscription;

		const metadataOrganizationId =
			subscription.metadata?.organizationId ??
			subscription.pending_update?.metadata?.organizationId;
		if (metadataOrganizationId) {
			const byMetadata = await this.prisma.organization.findUnique({
				where: { id: metadataOrganizationId },
			});
			if (byMetadata) return byMetadata;
		}

		const customerId =
			typeof subscription.customer === "string"
				? subscription.customer
				: subscription.customer?.id;
		if (customerId)
			return this.prisma.organization.findFirst({
				where: { stripeCustomerId: customerId },
			});
		return null;
	}

	private async invalidateOrganizationMembers(organizationId: string) {
		const organization = await this.prisma.organization.findUnique({
			where: { id: organizationId },
			select: { members: { select: { userId: true } } },
		});
		await Promise.all(
			(organization?.members ?? []).map((member) =>
				this.redis.del(RedisKey.userOrganizations(member.userId)),
			),
		);
	}

	/**
	 * Stripe is the source of truth: mirror the subscription and the plan its
	 * price points at onto the organization.
	 */
	async syncOrganizationSubscription(
		subscription: Stripe.Subscription,
		usePendingPlan = false,
	) {
		const organization = await this.organizationForSubscription(subscription);
		if (!organization) {
			this.logger.warn(
				`No organization matches Stripe subscription ${subscription.id}`,
			);
			return null;
		}

		const plan = await this.planForSubscription(subscription, usePendingPlan);
		const item = usePendingPlan
			? (subscription.pending_update?.subscription_items?.[0] ??
				subscription.items.data[0])
			: subscription.items.data[0];
		const customerId =
			typeof subscription.customer === "string"
				? subscription.customer
				: subscription.customer?.id;

		await this.prisma.organization.update({
			where: { id: organization.id },
			data: {
				stripeSubscriptionId: subscription.id,
				subscriptionStatus:
					STRIPE_STATUS_MAP[subscription.status] ?? subscription.status,
				subscriptionPeriodEnd: item?.current_period_end
					? new Date(item.current_period_end * 1000)
					: null,
				...(customerId ? { stripeCustomerId: customerId } : {}),
				...(plan ? { planId: plan.id } : {}),
			},
		});

		await this.invalidateOrganizationMembers(organization.id);
		return { organization, plan };
	}

	async handleWebhook(rawBody: Buffer | undefined, signature: string) {
		const stripe = this.stripeService.getClient();
		const webhookSecret = this.stripeService.webhookSecret();
		if (!rawBody || !signature || !webhookSecret)
			throw new ForbiddenException("Invalid Stripe webhook request");
		let event: Stripe.Event;
		try {
			event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
		} catch {
			throw new ForbiddenException("Invalid Stripe webhook signature");
		}

		try {
			switch (event.type) {
				case "customer.subscription.created":
					await this.onSubscriptionCreated(event);
					break;
				case "customer.subscription.updated":
					await this.onSubscriptionUpdated(event);
					break;
				case "customer.subscription.deleted":
					await this.onSubscriptionDeleted(event);
					break;
				case "invoice.paid":
				case "invoice.payment_succeeded":
				case "invoice.payment_failed":
					await this.syncFromInvoice(event.data.object as Stripe.Invoice);
					break;
				default:
					break;
			}
		} catch (error) {
			this.logger.error(
				`Failed to handle Stripe webhook ${event.id} (${event.type})`,
				error,
			);
			throw error;
		}

		return { received: true as const };
	}

	private async onSubscriptionCreated(
		event: Stripe.CustomerSubscriptionCreatedEvent,
	) {
		const sub = event.data.object;
		const synced = await this.syncOrganizationSubscription(sub);
		if (!synced) return;
		const priced = await this.pricedPlan(subscriptionItem(sub)?.price);
		await this.history.record({
			organizationId: synced.organization.id,
			type: "created",
			to: priced ? planRef(priced) : null,
			dedupeKey: eventKey(event.id),
		});
	}

	private async onSubscriptionUpdated(
		event: Stripe.CustomerSubscriptionUpdatedEvent,
	) {
		const sub = event.data.object;
		const previous = event.data.previous_attributes ?? {};
		const synced = await this.syncOrganizationSubscription(sub);
		if (!synced) return;
		const organizationId = synced.organization.id;

		await this.recordAppliedPlanChange(organizationId, sub, previous);

		const statusType = statusChangeType(previous.status, sub.status);
		if (statusType)
			await this.history.record({
				organizationId,
				type: statusType,
				dedupeKey: eventKey(event.id),
			});
	}

	/**
	 * An applied price change. Keyed like the endpoints' own row for the same
	 * change, so whichever writer lands second only fills in the actor.
	 */
	private async recordAppliedPlanChange(
		organizationId: string,
		sub: Stripe.Subscription,
		previous: Partial<Stripe.Subscription>,
	) {
		const item = subscriptionItem(sub);
		const oldPrice = previous.items?.data?.[0]?.price;
		const newPriceId = priceIdOf(item?.price);
		const oldPriceId = priceIdOf(oldPrice);
		if (!item || !newPriceId || !oldPriceId || oldPriceId === newPriceId) return;

		const [from, to] = await Promise.all([
			this.pricedPlan(oldPrice),
			this.pricedPlan(item.price),
		]);
		if (!from || !to) {
			this.logger.warn(
				`Skipping history for ${sub.id}: price ${oldPriceId} -> ${newPriceId} is not one of our plans`,
			);
			return;
		}
		await this.history.record({
			organizationId,
			type: planChangeType(from, to),
			from: planRef(from),
			to: planRef(to),
			actorId: null,
			dedupeKey: planChangeKey(sub.id, newPriceId, item.current_period_start),
		});
	}

	private async onSubscriptionDeleted(
		event: Stripe.CustomerSubscriptionDeletedEvent,
	) {
		const sub = event.data.object;
		const freePlanId = sub.metadata?.downgradeToPlanId;
		if (freePlanId) {
			await this.handOverToFree(event, freePlanId);
			return;
		}
		const synced = await this.syncOrganizationSubscription(sub);
		if (!synced) return;
		await this.history.record({
			organizationId: synced.organization.id,
			type: "cancelled",
			dedupeKey: eventKey(event.id),
		});
	}

	/**
	 * A subscription tagged for Free has ended: the workspace stays active on
	 * the Free plan with no Stripe subscription, instead of showing as ended.
	 */
	private async handOverToFree(
		event: Stripe.CustomerSubscriptionDeletedEvent,
		freePlanId: string,
	) {
		const sub = event.data.object;
		const organization = await this.organizationForSubscription(sub);
		if (!organization) {
			this.logger.warn(`No organization matches Stripe subscription ${sub.id}`);
			return;
		}
		await this.prisma.organization.update({
			where: { id: organization.id },
			data: {
				planId: freePlanId,
				stripeSubscriptionId: null,
				subscriptionPeriodEnd: null,
				subscriptionStatus: "active",
			},
		});
		await this.invalidateOrganizationMembers(organization.id);

		const from = await this.pricedPlan(subscriptionItem(sub)?.price);
		await this.history.record({
			organizationId: organization.id,
			type: "downgrade_applied",
			from: from ? planRef(from) : null,
			to: { planId: freePlanId, interval: "monthly" },
			dedupeKey: eventKey(event.id),
		});
	}

	private async syncFromInvoice(invoice: Stripe.Invoice) {
		const subscriptionRef = invoice.parent?.subscription_details?.subscription;
		if (!subscriptionRef) return;
		const subscriptionId =
			typeof subscriptionRef === "string" ? subscriptionRef : subscriptionRef.id;
		if (!subscriptionId) return;

		const stripe = this.stripeService.getClient();
		const subscription = await stripe.subscriptions.retrieve(subscriptionId, {
			expand: ["items.data.price"],
		});
		await this.syncOrganizationSubscription(
			subscription,
			invoice.status === "paid",
		);
	}
}
