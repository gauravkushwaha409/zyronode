import { ForbiddenException, Injectable, Logger } from "@nestjs/common";
import type Stripe from "stripe";
import { Plan } from "../../generated/prisma/client";
import { PrismaService } from "../../prisma/prisma.service";
import { RedisKey } from "../../redis/redis.keys";
import { RedisService } from "../../redis/redis.service";
import { StripeService } from "../../stripe/stripe.service";
import {
	classifyPlanChange,
	planRef,
	priceIdOf,
	STRIPE_STATUS_MAP,
	subscriptionItem,
} from "../plan-variant";
import {
	eventKey,
	planChangeKey,
	SubscriptionEventType,
	SubscriptionHistoryService,
} from "../subscription-history.service";
import { BillingOrganizationService } from "./billing-organization.service";
import { SubscriptionScheduleService } from "./subscription-schedule.service";

/** Stripe statuses a subscription never leaves. */
const TERMINAL_STATUSES = new Set(["canceled", "incomplete_expired"]);
/**
 * Mirrored statuses of a held subscription that another subscription may not
 * replace. Any other held status (past_due, suspended, cancelled, expired,
 * incomplete) is one the app sends back through checkout.
 */
const IN_GOOD_STANDING = new Set(["active", "trialing"]);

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
		private schedules: SubscriptionScheduleService,
	) {}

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
		return this.organizations.findPlanByStripePriceId(priceId);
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

	/**
	 * Whether `subscription` may be written onto `organization`. A workspace
	 * keeps the subscription it holds. Another one may take over only if it is
	 * live in Stripe now (not just in the event snapshot) and the held one is
	 * not in good standing; the held one is then cancelled so the customer is
	 * never billed twice. An ended subscription never re-attaches (late or
	 * retried events after a Free hand-over or a newer checkout).
	 */
	private async mayMirror(
		organization: {
			id: string;
			stripeSubscriptionId: string | null;
			subscriptionStatus: string | null;
		},
		subscription: Stripe.Subscription,
	) {
		const held = organization.stripeSubscriptionId;
		if (held === subscription.id) return true;

		const current = await this.stripeService
			.getClient()
			.subscriptions.retrieve(subscription.id);
		if (TERMINAL_STATUSES.has(current.status)) {
			this.logger.warn(
				`Ignoring ended Stripe subscription ${subscription.id}: organization ${organization.id} does not hold it`,
			);
			return false;
		}
		if (!held) return true;
		if (IN_GOOD_STANDING.has(organization.subscriptionStatus ?? "")) {
			this.logger.warn(
				`Ignoring Stripe subscription ${subscription.id}: organization ${organization.id} holds subscription ${held} in good standing`,
			);
			return false;
		}
		await this.cancelReplacedSubscription(held);
		return true;
	}

	/** Cancels a subscription another one replaces; already ended is done. */
	private async cancelReplacedSubscription(subscriptionId: string) {
		const stripe = this.stripeService.getClient();
		try {
			await stripe.subscriptions.cancel(subscriptionId, { prorate: false });
		} catch (error) {
			if (await this.subscriptionHasEnded(subscriptionId, error)) return;
			this.logger.error(
				`Could not cancel replaced Stripe subscription ${subscriptionId}`,
				error,
			);
			throw error;
		}
	}

	private async subscriptionHasEnded(subscriptionId: string, error: unknown) {
		if ((error as { code?: string })?.code === "resource_missing") return true;
		try {
			const subscription = await this.stripeService
				.getClient()
				.subscriptions.retrieve(subscriptionId);
			return TERMINAL_STATUSES.has(subscription.status);
		} catch (lookupError) {
			return (lookupError as { code?: string })?.code === "resource_missing";
		}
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
		if (!(await this.mayMirror(organization, subscription))) return null;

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

		this.logger.log(
			`[Stripe Webhook] Received event: ${event.type} (id: ${event.id})`,
		);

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
					this.logger.log(`[Stripe Webhook] Unhandled event type: ${event.type}`);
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
		const priced = await this.organizations.resolvePlanFromStripePrice(
			subscriptionItem(sub)?.price,
		);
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

		if (await this.recordAppliedPlanChange(organizationId, sub, previous))
			// A scheduled change that just applied leaves its schedule active
			// until the new phase ends; detach it so the next change can start.
			await this.schedules.detachApplied(sub);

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
	 * Returns whether the price changed.
	 */
	private async recordAppliedPlanChange(
		organizationId: string,
		sub: Stripe.Subscription,
		previous: Partial<Stripe.Subscription>,
	): Promise<boolean> {
		const item = subscriptionItem(sub);
		const oldPrice = previous.items?.data?.[0]?.price;
		const newPriceId = priceIdOf(item?.price);
		const oldPriceId = priceIdOf(oldPrice);
		if (!item || !newPriceId || !oldPriceId || oldPriceId === newPriceId)
			return false;

		const [from, to] = await Promise.all([
			this.organizations.resolvePlanFromStripePrice(oldPrice),
			this.organizations.resolvePlanFromStripePrice(item.price),
		]);
		if (!from || !to) {
			this.logger.warn(
				`Skipping history for ${sub.id}: price ${oldPriceId} -> ${newPriceId} is not one of our plans`,
			);
			return true;
		}
		await this.history.record({
			organizationId,
			type: classifyPlanChange(from, to),
			from: planRef(from),
			to: planRef(to),
			actorId: null,
			dedupeKey: planChangeKey(sub.id, newPriceId, item.current_period_start),
		});
		return true;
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
		// A retry after the hand-over finds the workspace already on Free and
		// only (re)writes the history row.
		const handedOver =
			organization.stripeSubscriptionId === null &&
			organization.planId === freePlanId;
		if (!handedOver) {
			if (!(await this.mayMirror(organization, sub))) return;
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
		}

		const from = await this.organizations.resolvePlanFromStripePrice(
			subscriptionItem(sub)?.price,
		);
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
