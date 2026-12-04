import {
	BadRequestException,
	ConflictException,
	Inject,
	Injectable,
	Logger,
	NotFoundException,
} from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import Stripe from "stripe";
import { appConfig } from "../config";
import type { Plan } from "../generated/prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { StripeService } from "../stripe/stripe.service";
import { BillingOrganizationService } from "./billing-organization.service";
import { BillingSyncService } from "./billing-sync.service";
import {
	basePlanSlug,
	intervalForPrice,
	type PlanInterval,
	planVariantId,
	STRIPE_STATUS_MAP,
} from "./plan-variant";
import {
	type ScheduledChange,
	SubscriptionScheduleService,
} from "./subscription-schedule.service";

type PlanChangeStatus = "applied" | "requires_action";
const SINGLE_INTERVAL_PLAN_SLUGS = new Set(["free", "enterprise"]);
const CONTACT_SALES_PLAN_SLUGS = new Set(["enterprise"]);

@Injectable()
export class BillingService {
	private readonly logger = new Logger(BillingService.name);
	constructor(
		private prisma: PrismaService,
		private stripeService: StripeService,
		private organizations: BillingOrganizationService,
		private sync: BillingSyncService,
		private schedules: SubscriptionScheduleService,
		@Inject(appConfig.KEY) private app: ConfigType<typeof appConfig>,
	) {}

	private requireStripe() {
		return this.stripeService.getClient();
	}

	private subscriptionPlanInterval(
		subscription: Stripe.Subscription,
	): PlanInterval {
		return intervalForPrice(subscription.items.data[0]?.price);
	}

	private billingPlanVariants(plan: Plan) {
		const slug = basePlanSlug(plan.slug);
		const isSingleInterval = SINGLE_INTERVAL_PLAN_SLUGS.has(slug);
		const isContactSales = CONTACT_SALES_PLAN_SLUGS.has(slug);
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
				id: planVariantId(plan.serialId, interval),
				uuid: `${plan.id}:${interval}`,
				name: plan.name,
				slug: isSingleInterval ? slug : `${slug}-${interval}`,
				price,
				currency: "usd",
				interval,
				is_active: plan.isActive,
				features: [] as string[],
				is_contact_sales: isContactSales,
				has_active_stripe_price: Boolean(stripePriceId),
				limits: [],
				ai_token_allowance: null,
				trial_enabled: false,
			};
		});
	}

	async listBillingPlans() {
		const plans = await this.prisma.plan.findMany({
			where: { isActive: true },
			orderBy: { monthlyPrice: "asc" },
		});
		return plans.flatMap((plan) => this.billingPlanVariants(plan));
	}

	async listWorkspaceBillingPlans() {
		const plans = await this.listBillingPlans();
		return plans.map((plan) => ({
			...plan,
			can_purchase:
				!plan.is_contact_sales && plan.price > 0 && plan.has_active_stripe_price,
			trial_days: null,
		}));
	}

	async getCurrentSubscription(
		userId: string,
		organizationId: string | undefined,
	) {
		const { organization } = await this.organizations.memberOrganization(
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
			plan_id: plan ? planVariantId(plan.serialId, interval) : 0,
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
		const plan = await this.prisma.plan.findFirst({
			where: { id: scheduled.planId },
		});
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
			expand: ["items.data.price"],
		});
	}

	private planChangeResponse(
		subscription: Stripe.Subscription,
		status: PlanChangeStatus,
		clientSecret: string | null,
		planId: number,
	) {
		return {
			status,
			client_secret: clientSecret,
			subscription_uuid: subscription.id,
			plan_id: planId,
			subscription_status:
				STRIPE_STATUS_MAP[subscription.status] ?? subscription.status,
		};
	}

	async previewUpgrade(
		userId: string,
		organizationId: string | undefined,
		planId: string | number,
	) {
		const stripe = this.requireStripe();
		const organization = await this.organizations.ownerOrganization(
			userId,
			organizationId,
		);
		const targetPlan = await this.organizations.findPlanVariant(planId);
		if (!targetPlan)
			throw new NotFoundException({
				message: "Plan not found",
				error_code: "checkout_plan_unavailable",
			});

		const subscription = await this.loadSubscriptionForChange(
			organization.stripeSubscriptionId,
		);
		const item = subscription.items.data[0];
		if (!item) throw new BadRequestException("The subscription has no items");

		const priceId = this.organizations.planPriceId(
			targetPlan.plan,
			targetPlan.interval,
		);
		if (!priceId)
			throw new BadRequestException({
				message: "This plan has no Stripe price for the current interval",
				error_code: "checkout_plan_unavailable",
			});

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

	/**
	 * Swaps the subscription item and immediately invoices the proration. With
	 * `pending_if_incomplete` the change is only applied once the invoice is
	 * paid, so a declined or abandoned bank check leaves the old plan in place.
	 */
	async upgradeSubscription(
		userId: string,
		organizationId: string | undefined,
		planId: string | number,
	) {
		const stripe = this.requireStripe();
		const organization = await this.organizations.ownerOrganization(
			userId,
			organizationId,
		);
		const targetPlan = await this.organizations.findPlanVariant(planId);
		if (!targetPlan)
			throw new NotFoundException({
				message: "Plan not found",
				error_code: "checkout_plan_unavailable",
			});

		const subscription = await this.loadSubscriptionForChange(
			organization.stripeSubscriptionId,
		);
		const item = subscription.items.data[0];
		if (!item) throw new BadRequestException("The subscription has no items");

		const priceId = this.organizations.planPriceId(
			targetPlan.plan,
			targetPlan.interval,
		);
		if (!priceId)
			throw new BadRequestException({
				message: "This plan has no Stripe price for the current interval",
				error_code: "checkout_plan_unavailable",
			});

		const prorationDate = Math.floor(Date.now() / 1000);
		const updated = await stripe.subscriptions.update(subscription.id, {
			items: [{ id: item.id, price: priceId }],
			proration_behavior: "always_invoice",
			payment_behavior: "pending_if_incomplete",
			proration_date: prorationDate,
			metadata: {
				...subscription.metadata,
				organizationId: organization.id,
				pendingPlanId: targetPlan.plan.id,
			},
			expand: ["latest_invoice"],
		});

		const invoice = updated.latest_invoice as Stripe.Invoice | null;
		if (invoice?.status === "paid") {
			await this.sync.syncOrganizationSubscription(updated);
			return this.planChangeResponse(
				updated,
				"applied",
				null,
				planVariantId(targetPlan.plan.serialId, targetPlan.interval),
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
	 * Called after Stripe.js finished the bank's check (or when a redirect
	 * brought the member back). The pending update is applied by Stripe once
	 * the invoice is paid; until then the caller should poll.
	 */
	async completePendingPlanChange(
		userId: string,
		organizationId: string | undefined,
	) {
		const stripe = this.requireStripe();
		const organization = await this.organizations.ownerOrganization(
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
			if (invoice?.status === "paid") {
				const synced = await this.sync.syncOrganizationSubscription(
					subscription,
					true,
				);
				const pendingPrice =
					subscription.pending_update.subscription_items?.[0]?.price;
				return this.planChangeResponse(
					subscription,
					"applied",
					null,
					synced?.plan
						? planVariantId(synced.plan.serialId, intervalForPrice(pendingPrice))
						: 0,
				);
			}
			throw new ConflictException({
				message: "The plan change payment is still pending",
				error_code: "plan_change_payment_pending",
			});
		}

		const currentPriceId = subscription.items.data[0]?.price?.id;
		const plan = currentPriceId
			? await this.organizations.planForPrice(currentPriceId)
			: null;
		if (plan && plan.id !== organization.planId) {
			const synced = await this.sync.syncOrganizationSubscription(subscription);
			const appliedPlan = synced?.plan ?? plan;
			return this.planChangeResponse(
				subscription,
				"applied",
				null,
				planVariantId(
					appliedPlan.serialId,
					this.subscriptionPlanInterval(subscription),
				),
			);
		}

		throw new NotFoundException({
			message: "No plan change is pending",
			error_code: "plan_change_not_pending",
		});
	}

	async createCheckoutSession(
		organizationId: string,
		userId: string,
		planId: string,
		interval: "month" | "year",
	) {
		const stripe = this.requireStripe();
		const organization = await this.organizations.ownerOrganization(
			userId,
			organizationId,
		);
		const plan = await this.prisma.plan.findFirst({
			where: { id: planId, isActive: true },
		});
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
		if (!organization.stripeCustomerId)
			await this.prisma.organization.update({
				where: { id: organizationId },
				data: { stripeCustomerId: customer },
			});
		const session = await stripe.checkout.sessions.create({
			mode: "subscription",
			customer,
			line_items: [{ price: priceId, quantity: 1 }],
			success_url: `${this.app.appUrl}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
			cancel_url: `${this.app.appUrl}/billing`,
			metadata: { organizationId, planId: plan.id },
			subscription_data: { metadata: { organizationId, planId: plan.id } },
		});
		return { message: "Checkout session created", data: { url: session.url } };
	}

	async createPortalSession(organizationId: string, userId: string) {
		const stripe = this.requireStripe();
		const organization = await this.organizations.ownerOrganization(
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
}
