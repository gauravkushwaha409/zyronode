import {
	BadRequestException,
	ConflictException,
	ForbiddenException,
	Injectable,
	InternalServerErrorException,
	Logger,
	NotFoundException,
} from "@nestjs/common";
import Stripe from "stripe";
import type { Plan } from "../generated/prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { RedisKey } from "../redis/redis.keys";
import { RedisService } from "../redis/redis.service";
import { SYSTEM_ROLE_IDS } from "../role/role.constants";

const STRIPE_STATUS_MAP: Record<string, string> = {
	active: "active",
	trialing: "trialing",
	past_due: "past_due",
	unpaid: "past_due",
	incomplete: "past_due",
	incomplete_expired: "expired",
	canceled: "cancelled",
	paused: "suspended",
};

type PlanChangeStatus = "applied" | "requires_action";
type PlanInterval = "monthly" | "annually";

const SINGLE_INTERVAL_PLAN_SLUGS = new Set(["free", "enterprise"]);
const CONTACT_SALES_PLAN_SLUGS = new Set(["enterprise"]);

function basePlanSlug(slug: string) {
	return slug.replace(/-(monthly|annually)$/, "");
}

/**
 * The portal catalog sells one row per billing interval. Plans are stored as
 * one row holding both prices, so each interval gets a stable numeric id:
 * `serialId * 2 - 1` for monthly and `serialId * 2` for annually.
 */
function planVariantId(serialId: number, interval: PlanInterval) {
	return interval === "monthly" ? serialId * 2 - 1 : serialId * 2;
}

function planVariantInterval(planId: number): PlanInterval {
	return planId % 2 === 1 ? "monthly" : "annually";
}

@Injectable()
export class BillingService {
	private readonly logger = new Logger(BillingService.name);
	private readonly stripe = process.env.STRIPE_SECRET_KEY
		? new Stripe(process.env.STRIPE_SECRET_KEY)
		: null;

	constructor(
		private prisma: PrismaService,
		private redis: RedisService,
	) {}

	private requireStripe() {
		if (!this.stripe)
			throw new InternalServerErrorException("Stripe is not configured");
		return this.stripe;
	}

	private async ownerOrganization(organizationId: string, userId: string) {
		const member = await this.prisma.organizationMember.findUnique({
			where: { userId_organizationId: { userId, organizationId } },
		});
		if (!member)
			throw new ForbiddenException("You are not a member of this organization");
		if (member.roleId !== SYSTEM_ROLE_IDS.OWNER)
			throw new ForbiddenException(
				"Only the organization owner can manage billing",
			);
		const organization = await this.prisma.organization.findUnique({
			where: { id: organizationId },
			include: { plan: true },
		});
		if (!organization) throw new NotFoundException("Organization not found");
		return organization;
	}

	/**
	 * The billing-subscription routes have no organization in the path: the
	 * active workspace comes from the `organization` cookie, then the user's
	 * last organization.
	 */
	private async resolveOrganizationId(
		userId: string,
		organizationId: string | undefined,
	) {
		let resolvedId = organizationId;
		if (!resolvedId) {
			const user = await this.prisma.user.findUnique({
				where: { id: userId },
				select: { lastOrgId: true },
			});
			resolvedId = user?.lastOrgId ?? undefined;
		}
		if (!resolvedId) {
			const membership = await this.prisma.organizationMember.findFirst({
				where: { userId },
				select: { organizationId: true },
			});
			resolvedId = membership?.organizationId;
		}
		if (!resolvedId)
			throw new BadRequestException({
				message: "No organization selected",
				error_code: "ORGANIZATION_NOT_SELECTED",
			});
		return resolvedId;
	}

	/** Any member may read the active workspace's billing state. */
	private async memberOrganization(
		userId: string,
		organizationId: string | undefined,
	) {
		const resolvedId = await this.resolveOrganizationId(userId, organizationId);
		const member = await this.prisma.organizationMember.findUnique({
			where: {
				userId_organizationId: { userId, organizationId: resolvedId },
			},
		});
		if (!member)
			throw new ForbiddenException({
				message: "You are not a member of this organization",
				error_code: "NOT_ORGANIZATION_MEMBER",
			});
		const organization = await this.prisma.organization.findUnique({
			where: { id: resolvedId },
			include: { plan: true },
		});
		if (!organization) throw new NotFoundException("Organization not found");
		return { organization, member };
	}

	/** Only the owner may change billing. */
	private async currentOrganization(
		userId: string,
		organizationId: string | undefined,
	) {
		const { organization, member } = await this.memberOrganization(
			userId,
			organizationId,
		);
		if (member.roleId !== SYSTEM_ROLE_IDS.OWNER)
			throw new ForbiddenException({
				message: "Only the organization owner can manage billing",
				error_code: "BILLING_MANAGE_REQUIRED",
			});
		return organization;
	}

	private async findPlanVariant(
		planId: string | number,
	): Promise<{ plan: Plan; interval: PlanInterval } | null> {
		if (typeof planId === "number") {
			const interval = planVariantInterval(planId);
			const serialId = Math.ceil(planId / 2);
			const plan = await this.prisma.plan.findFirst({
				where: { serialId, isActive: true },
			});
			return plan ? { plan, interval } : null;
		}

		let slug = planId;
		let interval: PlanInterval = "monthly";
		if (planId.endsWith("-annually")) {
			slug = planId.slice(0, -"-annually".length);
			interval = "annually";
		} else if (planId.endsWith("-monthly")) {
			slug = planId.slice(0, -"-monthly".length);
		}
		const plan = await this.prisma.plan.findFirst({
			where: { OR: [{ id: planId }, { slug }], isActive: true },
		});
		return plan ? { plan, interval } : null;
	}

	private planPriceId(plan: Plan, interval: PlanInterval) {
		return interval === "annually"
			? plan.stripeAnnualPriceId
			: plan.stripeMonthlyPriceId;
	}

	private intervalForPrice(
		price: Stripe.Price | string | null | undefined,
	): PlanInterval {
		const recurring = typeof price === "string" ? undefined : price?.recurring;
		return recurring?.interval === "year" ? "annually" : "monthly";
	}

	private subscriptionPlanInterval(
		subscription: Stripe.Subscription,
	): PlanInterval {
		return this.intervalForPrice(subscription.items.data[0]?.price);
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
		const { organization } = await this.memberOrganization(
			userId,
			organizationId,
		);
		const plan = organization.plan;

		let subscription: Stripe.Subscription | null = null;
		if (this.stripe && organization.stripeSubscriptionId) {
			try {
				subscription = await this.stripe.subscriptions.retrieve(
					organization.stripeSubscriptionId,
					{ expand: ["items.data.price"] },
				);
			} catch (error) {
				this.logger.warn(
					`Could not load Stripe subscription ${organization.stripeSubscriptionId}`,
					error,
				);
			}
		}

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
			auto_renew: subscription ? !subscription.cancel_at_period_end : true,
			cancel_at_period_end: subscription?.cancel_at_period_end ?? false,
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
			scheduled_downgrade_plan_id: null,
			data_deletion_acknowledged: false,
			data_deletion_acknowledged_at: null,
			created_at: organization.createdAt.toISOString(),
			billing_details_missing: false,
			price_paid: pricePaid,
		};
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
		return this.prisma.plan.findFirst({
			where: {
				OR: [{ stripeMonthlyPriceId: priceId }, { stripeAnnualPriceId: priceId }],
			},
		});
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
	private async syncOrganizationSubscription(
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
		const organization = await this.currentOrganization(userId, organizationId);
		const targetPlan = await this.findPlanVariant(planId);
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

		const priceId = this.planPriceId(targetPlan.plan, targetPlan.interval);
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
		const organization = await this.currentOrganization(userId, organizationId);
		const targetPlan = await this.findPlanVariant(planId);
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

		const priceId = this.planPriceId(targetPlan.plan, targetPlan.interval);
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
			await this.syncOrganizationSubscription(updated);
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
		const organization = await this.currentOrganization(userId, organizationId);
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
				const synced = await this.syncOrganizationSubscription(subscription, true);
				const pendingPrice =
					subscription.pending_update.subscription_items?.[0]?.price;
				return this.planChangeResponse(
					subscription,
					"applied",
					null,
					synced?.plan
						? planVariantId(synced.plan.serialId, this.intervalForPrice(pendingPrice))
						: 0,
				);
			}
			throw new ConflictException({
				message: "The plan change payment is still pending",
				error_code: "plan_change_payment_pending",
			});
		}

		const plan = await this.planForSubscription(subscription);
		if (plan && plan.id !== organization.planId) {
			const synced = await this.syncOrganizationSubscription(subscription);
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
		const organization = await this.ownerOrganization(organizationId, userId);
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
		const appUrl =
			process.env.VITE_APP_URL?.replace(
				/\$\{([^}]+)\}|\$([A-Z0-9_]+)/g,
				(_, b, c) => process.env[b ?? c] ?? "",
			) ?? "http://localhost:3000";
		const session = await stripe.checkout.sessions.create({
			mode: "subscription",
			customer,
			line_items: [{ price: priceId, quantity: 1 }],
			success_url: `${appUrl}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
			cancel_url: `${appUrl}/billing`,
			metadata: { organizationId, planId: plan.id },
			subscription_data: { metadata: { organizationId, planId: plan.id } },
		});
		return { message: "Checkout session created", data: { url: session.url } };
	}

	async createPortalSession(organizationId: string, userId: string) {
		const stripe = this.requireStripe();
		const organization = await this.ownerOrganization(organizationId, userId);
		if (!organization.stripeCustomerId)
			throw new NotFoundException(
				"No Stripe customer exists for this organization",
			);
		const appUrl =
			process.env.VITE_APP_URL?.replace(
				/\$\{([^}]+)\}|\$([A-Z0-9_]+)/g,
				(_, b, c) => process.env[b ?? c] ?? "",
			) ?? "http://localhost:3000";
		const session = await stripe.billingPortal.sessions.create({
			customer: organization.stripeCustomerId,
			return_url: `${appUrl}/billing`,
		});
		return { message: "Portal session created", data: { url: session.url } };
	}

	async handleWebhook(rawBody: Buffer | undefined, signature: string) {
		const stripe = this.requireStripe();
		if (!rawBody || !signature || !process.env.STRIPE_WEBHOOK_SECRET)
			throw new ForbiddenException("Invalid Stripe webhook request");
		let event: Stripe.Event;
		try {
			event = stripe.webhooks.constructEvent(
				rawBody,
				signature,
				process.env.STRIPE_WEBHOOK_SECRET,
			);
		} catch {
			throw new ForbiddenException("Invalid Stripe webhook signature");
		}

		try {
			switch (event.type) {
				case "customer.subscription.created":
				case "customer.subscription.updated":
				case "customer.subscription.deleted":
					await this.syncOrganizationSubscription(
						event.data.object as Stripe.Subscription,
					);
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

		return { received: true };
	}

	private async syncFromInvoice(invoice: Stripe.Invoice) {
		const subscriptionRef = invoice.parent?.subscription_details?.subscription;
		if (!subscriptionRef) return;
		const subscriptionId =
			typeof subscriptionRef === "string" ? subscriptionRef : subscriptionRef.id;
		if (!subscriptionId) return;

		const stripe = this.requireStripe();
		const subscription = await stripe.subscriptions.retrieve(subscriptionId, {
			expand: ["items.data.price"],
		});
		await this.syncOrganizationSubscription(
			subscription,
			invoice.status === "paid",
		);
	}
}
