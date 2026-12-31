import {
	BadRequestException,
	ConflictException,
	ForbiddenException,
	Inject,
	Injectable,
	Logger,
	NotFoundException,
} from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import Stripe from "stripe";
import { appConfig } from "@/config";
import { Plan } from "@/generated/prisma/client";
import { StripeService } from "@/infrastructure/stripe/stripe.service";
import {
	classifyPlanChange,
	intervalForPrice,
	type PlanInterval,
	type PricedPlan,
	planRef,
	planVariantId,
	priceIdOf,
	STRIPE_STATUS_MAP,
	subscriptionItem,
	subscriptionPriceId,
} from "@/modules/billing/plan-variant";
import { BillingOrganizationRepository } from "@/modules/billing/repositories/billing-organization.repository";
import {
	planChangeKey,
	SubscriptionHistoryService,
} from "@/modules/billing/subscription-history.service";
import { BillingOrganizationService } from "./billing-organization.service";
import { StripeWebhookService } from "./stripe-webhook.service";
import {
	type ScheduledChange,
	SubscriptionScheduleService,
} from "./subscription-schedule.service";

type PlanChangeStatus = "applied" | "requires_action";
/** What the caller meant; the recorded type is classified from the plans. */
export type PlanChangeKind = "upgraded" | "cycle_switched_to_annual";

export type PlanChangeTarget = PricedPlan;

export interface PlanChangeResult {
	status: PlanChangeStatus;
	client_secret: string | null;
	subscription_uuid: string;
	/** Still the old plan while `status` is `requires_action`. */
	plan_id: number;
	subscription_status: string;
}

const SINGLE_INTERVAL_PLAN_SLUGS = new Set(["free"]);
/** Mirrored statuses of a held subscription that checkout may not replace. */
const ACTIVE_SUBSCRIPTION_STATUSES = new Set(["active", "trialing"]);

/** The old price: the one credited by the change's proration line. */
function replacedPriceId(invoice: Stripe.Invoice) {
	const credit = invoice.lines?.data.find(
		(line) =>
			line.amount < 0 && line.parent?.subscription_item_details?.proration,
	);
	return priceIdOf(credit?.pricing?.price_details?.price);
}

@Injectable()
export class BillingService {
	private readonly logger = new Logger(BillingService.name);
	constructor(
		private stripeService: StripeService,
		private billingOrganizationService: BillingOrganizationService,
		private billingOrganizationRepository: BillingOrganizationRepository,
		private stripeWebhookService: StripeWebhookService,
		private schedules: SubscriptionScheduleService,
		private history: SubscriptionHistoryService,
		@Inject(appConfig.KEY) private app: ConfigType<typeof appConfig>,
	) {}

	/**
	 *
	 * @returns stripe client, or throws if the secret key is not configured.
	 */
	private requireStripe() {
		return this.stripeService.getClient();
	}

	private subscriptionPlanInterval(
		subscription: Stripe.Subscription,
	): PlanInterval {
		return intervalForPrice(subscription.items.data[0]?.price);
	}

	private billingPlanVariants(plan: Plan) {
		const isSingleInterval = SINGLE_INTERVAL_PLAN_SLUGS.has(plan.name);
		const intervals: PlanInterval[] = isSingleInterval
			? ["monthly"]
			: ["monthly", "annually"];

		return intervals.map((interval) => {
			const price = interval === "annually" ? plan.annualPrice : plan.monthlyPrice;
			const stripePriceId =
				interval === "annually"
					? plan.stripeAnnualPriceId
					: plan.stripeMonthlyPriceId;
			return {
				id: plan.id,
				uuid: `${plan.id}:${interval}`,
				name: plan.name,
				price,
				currency: "usd",
				interval,
				is_active: plan.isActive,
				features: [] as string[],
				is_contact_sales: false,
				has_active_stripe_price: Boolean(stripePriceId),
				limits: [],
				ai_token_allowance: null,
				trial_enabled: false,
			};
		});
	}

	/**
	 * Fetches all active plans from the repository and maps them to billing variants.
	 * @see listWorkspaceBillingPlans — the only caller of this private method.
	 */
	private async listBillingPlans() {
		const plans = await this.billingOrganizationRepository.findActivePlans();
		return plans.flatMap((plan) => this.billingPlanVariants(plan));
	}

	/**
	 * List all billing plans
	 * @returns List of all billing plans with their details.
	 */
	async listWorkspaceBillingPlans() {
		const plans = await this.listBillingPlans();
		return plans.map((plan) => ({
			...plan,
			can_purchase: plan.price > 0 && plan.has_active_stripe_price,
			trial_days: null,
		}));
	}

	async getCurrentSubscription(
		userId: string,
		organizationId: string | undefined,
	) {
		const { organization } =
			await this.billingOrganizationService.getMemberOrganization(
				userId,
				organizationId,
			);
		const plan = organization.plan;

		let subscription: Stripe.Subscription | null = null;
		if (organization.stripeSubscriptionId && this.stripeService.isConfigured()) {
			try {
				subscription = await this.requireStripe().subscriptions.retrieve(
					organization.stripeSubscriptionId,
					{ expand: ["items.data.price", "schedule"] },
				);
			} catch (error) {
				this.logger.warn(
					`Could not load Stripe subscription ${organization.stripeSubscriptionId}`,
					error,
				);
			}
		}
		const scheduled = subscription
			? await this.scheduledChange(subscription)
			: null;
		// A Free downgrade is a cancellation underneath; the overview shows it
		// as a scheduled downgrade instead.
		const cancelAtPeriodEnd =
			scheduled?.kind !== "downgrade_to_free" &&
			(subscription?.cancel_at_period_end ?? false);
		const autoRenew = subscription ? !subscription.cancel_at_period_end : true;
		const scheduledDowngradePlanId = await this.scheduledPlanVariantId(scheduled);

		const interval = subscription
			? this.subscriptionPlanInterval(subscription)
			: "monthly";
		const item = subscription?.items.data[0];
		const status = organization.subscriptionStatus
			? (STRIPE_STATUS_MAP[organization.subscriptionStatus] ??
				organization.subscriptionStatus)
			: "active";
		const currentPeriodStart = item?.current_period_start
			? new Date(item.current_period_start * 1000).toISOString()
			: null;
		const currentPeriodEnd = item?.current_period_end
			? new Date(item.current_period_end * 1000).toISOString()
			: (organization.subscriptionPeriodEnd?.toISOString() ?? null);
		const pricePaid = plan
			? interval === "annually"
				? plan.annualPrice
				: plan.monthlyPrice
			: null;

		return {
			subscription_uuid: organization.stripeSubscriptionId ?? organization.id,
			plan_id: plan ? plan.id : null,
			plan_name: plan ? plan.name : null,
			status,
			auto_renew: autoRenew,
			cancel_at_period_end: cancelAtPeriodEnd,
			current_period_start: currentPeriodStart,
			current_period_end: currentPeriodEnd,
			billing_cycle: interval,
			trial_ends_at: null,
			trial_used_at: null,
			can_start_trial: false,
			trial_state: null,
			trialed_plan_id: null,
			trial_days_left: null,
			past_due_at: null,
			grace_period_ends_at: null,
			scheduled_downgrade_plan_id: scheduledDowngradePlanId,
			data_deletion_acknowledged: false,
			data_deletion_acknowledged_at: null,
			created_at: organization.createdAt.toISOString(),
			billing_details_missing: false,
			price_paid: pricePaid,
		};
	}

	private async scheduledChange(
		subscription: Stripe.Subscription,
	): Promise<ScheduledChange | null> {
		try {
			return await this.schedules.read(subscription);
		} catch (error) {
			this.logger.warn(`Could not read the schedule of ${subscription.id}`, error);
			return null;
		}
	}

	private async scheduledPlanVariantId(scheduled: ScheduledChange | null) {
		if (!scheduled) return null;
		const plan = await this.billingOrganizationRepository.findPlanById(
			scheduled.planId,
		);
		return plan ? planVariantId(plan.serialId, scheduled.interval) : null;
	}

	private async loadSubscriptionForChange(stripeSubscriptionId: string | null) {
		const stripe = this.requireStripe();
		if (!stripeSubscriptionId)
			throw new BadRequestException({
				message: "This organization has no active subscription",
				error_code: "subscription_not_found",
			});
		return stripe.subscriptions.retrieve(stripeSubscriptionId, {
			expand: ["items.data.price", "schedule"],
		});
	}

	private planChangeResponse(
		subscription: Stripe.Subscription,
		status: PlanChangeStatus,
		clientSecret: string | null,
		planId: number,
	): PlanChangeResult {
		return {
			status,
			client_secret: clientSecret,
			subscription_uuid: subscription.id,
			plan_id: planId,
			subscription_status:
				STRIPE_STATUS_MAP[subscription.status] ?? subscription.status,
		};
	}

	private async requirePlanVariant(
		planId: string | number,
	): Promise<PlanChangeTarget> {
		const target =
			await this.billingOrganizationService.resolvePlanVariant(planId);
		if (!target)
			throw new NotFoundException({
				message: "Plan not found",
				error_code: "checkout_plan_unavailable",
			});
		return target;
	}

	private requirePriceId(target: PlanChangeTarget) {
		const priceId = this.billingOrganizationService.getStripePriceIdForPlan(
			target.plan,
			target.interval,
		);
		if (!priceId)
			throw new BadRequestException({
				message: "This plan has no Stripe price for the current interval",
				error_code: "checkout_plan_unavailable",
			});
		return priceId;
	}

	/**
	 * One history row per applied change. The webhook writes the same key and
	 * the same classified type with no actor; whichever lands second only
	 * fills in the actor. `kind` is used only when the old price is not ours.
	 */
	private recordPlanChange(
		organizationId: string,
		actorId: string,
		kind: PlanChangeKind,
		subscriptionId: string,
		from: PlanChangeTarget | null,
		to: PlanChangeTarget,
		applied: { priceId: string; periodStart: number },
	) {
		return this.history.record({
			organizationId,
			type: from ? classifyPlanChange(from, to) : kind,
			actorId,
			from: from ? planRef(from) : null,
			to: planRef(to),
			dedupeKey: planChangeKey(
				subscriptionId,
				applied.priceId,
				applied.periodStart,
			),
		});
	}

	async previewUpgrade(
		userId: string,
		organizationId: string | undefined,
		planId: string | number,
	) {
		const target = await this.requirePlanVariant(planId);
		return this.previewPlanChange(userId, organizationId, target, "upgraded");
	}

	/** The prorated charge `applyPlanChange` would invoice today. */
	async previewPlanChange(
		userId: string,
		organizationId: string | undefined,
		target: PlanChangeTarget,
		kind: PlanChangeKind,
	) {
		const stripe = this.requireStripe();
		const organization =
			await this.billingOrganizationService.getOwnerOrganization(
				userId,
				organizationId,
			);
		const subscription = await this.loadSubscriptionForChange(
			organization.stripeSubscriptionId,
		);
		const item = subscriptionItem(subscription);
		if (!item) throw new BadRequestException("The subscription has no items");
		const priceId = this.requirePriceId(target);
		if (kind === "upgraded")
			this.assertUpgrade(
				subscription,
				await this.billingOrganizationService.resolvePlanFromStripePrice(
					item.price,
				),
				target,
				priceId,
			);

		const preview = await stripe.invoices.createPreview({
			subscription: subscription.id,
			subscription_details: {
				items: [{ id: item.id, price: priceId }],
				proration_behavior: "always_invoice",
				proration_date: Math.floor(Date.now() / 1000),
			},
		});

		const taxAmount =
			preview.total_excluding_tax !== null
				? preview.total - preview.total_excluding_tax
				: null;

		return {
			amount_due: preview.subtotal_excluding_tax ?? preview.subtotal,
			currency: preview.currency,
			tax_amount: taxAmount,
			total: preview.total,
		};
	}

	async upgradeSubscription(
		userId: string,
		organizationId: string | undefined,
		planId: string | number,
	) {
		const target = await this.requirePlanVariant(planId);
		return this.applyPlanChange(userId, organizationId, target, "upgraded");
	}

	/**
	 * Swaps the subscription item and immediately invoices the proration. With
	 * `pending_if_incomplete` the change is only applied once the invoice is
	 * paid, so a declined or abandoned bank check leaves the old plan in place.
	 *
	 * A pending cancellation is resumed first, or a scheduled change released.
	 * Neither is undone if the payment then fails (owner decision).
	 */
	async applyPlanChange(
		userId: string,
		organizationId: string | undefined,
		target: PlanChangeTarget,
		kind: PlanChangeKind,
	): Promise<PlanChangeResult> {
		const stripe = this.requireStripe();
		const organization =
			await this.billingOrganizationService.getOwnerOrganization(
				userId,
				organizationId,
			);
		const subscription = await this.loadSubscriptionForChange(
			organization.stripeSubscriptionId,
		);
		const item = subscriptionItem(subscription);
		if (!item) throw new BadRequestException("The subscription has no items");
		const priceId = this.requirePriceId(target);
		const from = await this.billingOrganizationService.resolvePlanFromStripePrice(
			subscriptionItem(subscription)?.price,
		);
		if (kind === "upgraded")
			this.assertUpgrade(subscription, from, target, priceId);

		await this.clearPendingChange(subscription, organization.id, userId);

		// No `metadata`: the subscription already carries `organizationId`
		// from checkout, and this change has nothing to add.
		const updated = await stripe.subscriptions.update(subscription.id, {
			items: [{ id: item.id, price: priceId }],
			proration_behavior: "always_invoice",
			payment_behavior: "pending_if_incomplete",
			proration_date: Math.floor(Date.now() / 1000),
			expand: ["latest_invoice"],
		});

		const invoice = updated.latest_invoice as Stripe.Invoice | null;
		if (invoice?.status === "paid") {
			await this.syncOrganizationSubscription(updated);
			await this.recordPlanChange(
				organization.id,
				userId,
				kind,
				updated.id,
				from,
				target,
				{
					priceId,
					periodStart: (subscriptionItem(updated) ?? item).current_period_start,
				},
			);
			return this.planChangeResponse(
				updated,
				"applied",
				null,
				planVariantId(target.plan.serialId, target.interval),
			);
		}

		if (invoice?.last_finalization_error) {
			throw new BadRequestException({
				message: "The prorated upgrade charge was declined",
				error_code: "plan_change_payment_declined",
			});
		}

		const clientSecret = invoice?.confirmation_secret?.client_secret ?? null;
		if (!clientSecret)
			throw new BadRequestException({
				message: "The payment could not be started",
				error_code: "payment_provider_unavailable",
			});

		return this.planChangeResponse(
			updated,
			"requires_action",
			clientSecret,
			organization.plan
				? planVariantId(
						organization.plan.serialId,
						this.subscriptionPlanInterval(updated),
					)
				: 0,
		);
	}

	/**
	 * The upgrade route only moves to a dearer price. Anything else would be
	 * applied at once, with a credit, and would first resume a cancellation or
	 * release a scheduled change. A current price that no plan sells is only
	 * checked for being a different price.
	 */
	private assertUpgrade(
		subscription: Stripe.Subscription,
		from: PlanChangeTarget | null,
		target: PlanChangeTarget,
		priceId: string,
	) {
		if (
			priceId === subscriptionPriceId(subscription) ||
			(from && classifyPlanChange(from, target) !== "upgraded")
		)
			throw new BadRequestException({
				message: "Only a move to a more expensive plan is an upgrade",
				error_code: "plan_change_not_upgrade",
			});
	}

	/**
	 * Auto-resume a pending cancellation (and drop a Free-downgrade tag), or
	 * release a scheduled change, before the price changes.
	 */
	private async clearPendingChange(
		subscription: Stripe.Subscription,
		organizationId: string,
		userId: string,
	) {
		if (subscription.cancel_at_period_end) {
			await this.requireStripe().subscriptions.update(subscription.id, {
				cancel_at_period_end: false,
				metadata: { downgradeToPlanId: "" },
			});
			await this.history.record({
				organizationId,
				type: "resumed",
				actorId: userId,
			});
			return;
		}
		await this.schedules.release(
			subscription,
			organizationId,
			userId,
			"replaced_by_upgrade",
		);
	}

	/**
	 * Called after Stripe.js finished the bank's check (or when a redirect
	 * brought the member back). The pending update is applied by Stripe once
	 * the invoice is paid; until then the caller should poll. The webhook may
	 * already have mirrored the new plan, so an applied change is recognised
	 * by its paid `subscription_update` invoice, not by the stored plan.
	 */
	async completePendingPlanChange(
		userId: string,
		organizationId: string | undefined,
	): Promise<PlanChangeResult> {
		const stripe = this.requireStripe();
		const organization =
			await this.billingOrganizationService.getOwnerOrganization(
				userId,
				organizationId,
			);
		if (!organization.stripeSubscriptionId)
			throw new BadRequestException({
				message: "This organization has no active subscription",
				error_code: "subscription_not_found",
			});

		const subscription = await stripe.subscriptions.retrieve(
			organization.stripeSubscriptionId,
			{ expand: ["latest_invoice"] },
		);
		const invoice = subscription.latest_invoice as Stripe.Invoice | null;

		if (subscription.pending_update) {
			if (invoice?.status !== "paid")
				throw new ConflictException({
					message: "The plan change payment is still pending",
					error_code: "plan_change_payment_pending",
				});
			await this.syncOrganizationSubscription(subscription, true);
			return this.completedPlanChange(
				organization.id,
				userId,
				subscription,
				subscriptionPriceId(subscription),
				subscription.pending_update.subscription_items?.[0],
			);
		}

		if (
			invoice?.status === "paid" &&
			invoice.billing_reason === "subscription_update"
		) {
			await this.syncOrganizationSubscription(subscription);
			return this.completedPlanChange(
				organization.id,
				userId,
				subscription,
				replacedPriceId(invoice),
				subscriptionItem(subscription),
			);
		}

		throw new NotFoundException({
			message: "No plan change is pending",
			error_code: "plan_change_not_pending",
		});
	}

	private async completedPlanChange(
		organizationId: string,
		userId: string,
		subscription: Stripe.Subscription,
		fromPriceId: string | undefined,
		appliedItem: Stripe.SubscriptionItem | undefined,
	) {
		const priceId = priceIdOf(appliedItem?.price);
		const to = await this.billingOrganizationService.resolvePlanFromStripePrice(
			appliedItem?.price,
		);
		if (!appliedItem || !priceId || !to)
			return this.planChangeResponse(subscription, "applied", null, 0);

		const from =
			await this.billingOrganizationService.resolvePlanFromStripePrice(
				fromPriceId,
			);
		await this.recordPlanChange(
			organizationId,
			userId,
			"upgraded",
			subscription.id,
			from,
			to,
			{ priceId, periodStart: appliedItem.current_period_start },
		);
		return this.planChangeResponse(
			subscription,
			"applied",
			null,
			planVariantId(to.plan.serialId, to.interval),
		);
	}

	/**
	 * Create a Stripe checkout session for a given plan and interval.
	 * @param organizationId
	 * @param userId
	 * @param planId
	 * @param interval
	 * @returns
	 */
	async createCheckoutSession(
		organizationId: string,
		userId: string,
		planId: string,
		interval: "month" | "year",
	) {
		const stripe = this.requireStripe();
		const organization =
			await this.billingOrganizationService.getOwnerOrganization(
				userId,
				organizationId,
			);
		if (
			organization.stripeSubscriptionId &&
			ACTIVE_SUBSCRIPTION_STATUSES.has(organization.subscriptionStatus ?? "")
		)
			throw new ConflictException({
				message: "This workspace already has an active subscription",
				error_code: "subscription_already_active",
			});
		// planId comes from the frontend as the plan's UUID id
		const plan = await this.billingOrganizationRepository.findPlanById(planId);
		if (!plan) throw new NotFoundException("Plan not found");
		const priceId =
			interval === "year" ? plan.stripeAnnualPriceId : plan.stripeMonthlyPriceId;
		if (!priceId)
			throw new NotFoundException(
				"This plan has no Stripe price for the selected interval",
			);
		const customer = organization.stripeCustomerId
			? organization.stripeCustomerId
			: (
					await stripe.customers.create({
						name: organization.name,
						metadata: { organizationId },
					})
				).id;
		if (!organization.stripeCustomerId) {
			await this.billingOrganizationRepository.updateStripeCustomerId(
				organizationId,
				customer,
			);
			await this.stripeWebhookService.invalidateOrganizationMembers(
				organizationId,
			);
		}
		const session = await stripe.checkout.sessions.create({
			mode: "subscription",
			customer,
			line_items: [{ price: priceId, quantity: 1 }],
			success_url: `${this.app.appUrl}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
			cancel_url: `${this.app.appUrl}/billing`,
			metadata: { organizationId, planId: plan.id },
			subscription_data: { metadata: { organizationId, planId: plan.id } },
			managed_payments: { enabled: false },
		});
		return { message: "Checkout session created", data: { url: session.url } };
	}

	async previewCheckout(
		organizationId: string,
		userId: string,
		planId: string,
		interval: "month" | "year",
	) {
		await this.billingOrganizationService.getOwnerOrganization(
			userId,
			organizationId,
		);
		const plan = await this.billingOrganizationRepository.findPlanById(planId);
		if (!plan) throw new NotFoundException("Plan not found");
		const price = interval === "year" ? plan.annualPrice : plan.monthlyPrice;
		return {
			plan_id: plan.id,
			plan_name: plan.name,
			interval,
			currency: "usd",
			subtotal: price,
			tax_amount: null,
			total_due_today: price,
			renewal_amount: price,
			renewal_interval: interval,
			tax_status: "not_collected",
			discount_amount: 0,
		};
	}

	async createPortalSession(organizationId: string, userId: string) {
		const stripe = this.requireStripe();
		const organization =
			await this.billingOrganizationService.getOwnerOrganization(
				userId,
				organizationId,
			);
		if (!organization.stripeCustomerId)
			throw new NotFoundException(
				"No Stripe customer exists for this organization",
			);
		const session = await stripe.billingPortal.sessions.create({
			customer: organization.stripeCustomerId,
			return_url: `${this.app.appUrl}/billing`,
		});
		return { message: "Portal session created", data: { url: session.url } };
	}

	async handleWebhook(rawBody: Buffer | undefined, signature: string) {
		const stripeClient = this.stripeService.getClient();
		const webhookSecret = this.stripeService.webhookSecret();

		if (!rawBody || !signature || !webhookSecret) {
			throw new ForbiddenException("Invalid Stripe webhook request");
		}

		let event: Stripe.Event;
		try {
			event = stripeClient.webhooks.constructEvent(
				rawBody,
				signature,
				webhookSecret,
			);
		} catch {
			throw new ForbiddenException("Invalid Stripe webhook signature");
		}

		this.logger.log(
			`[Stripe Webhook] Received event: ${event.type} (id: ${event.id})`,
		);

		await this.stripeWebhookService.handleEvent(event);

		return { received: true as const };
	}

	async syncOrganizationSubscription(
		subscription: Stripe.Subscription,
		usePendingPlan = false,
	) {
		return this.stripeWebhookService.syncOrganizationSubscription(
			subscription,
			usePendingPlan,
		);
	}
}
