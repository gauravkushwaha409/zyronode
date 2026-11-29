import {
	ForbiddenException,
	Injectable,
	InternalServerErrorException,
	NotFoundException,
} from "@nestjs/common";
import Stripe from "stripe";
import { PrismaService } from "../prisma/prisma.service";
import { RedisKey } from "../redis/redis.keys";
import { RedisService } from "../redis/redis.service";
import { SYSTEM_ROLE_IDS } from "../role/role.constants";

@Injectable()
export class BillingService {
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
		if (
			[
				"customer.subscription.created",
				"customer.subscription.updated",
				"customer.subscription.deleted",
			].includes(event.type)
		) {
			const subscription = event.data.object as Stripe.Subscription;
			const organizationId = subscription.metadata.organizationId;
			if (organizationId) {
				const planId = subscription.metadata.planId || undefined;
				await this.prisma.organization.update({
					where: { id: organizationId },
					data: {
						stripeCustomerId: String(subscription.customer),
						stripeSubscriptionId: subscription.id,
						subscriptionStatus: subscription.status,
						subscriptionPeriodEnd: new Date(
							subscription.items.data[0]?.current_period_end
								? subscription.items.data[0].current_period_end * 1000
								: Date.now(),
						),
						...(planId ? { planId } : {}),
					},
				});
				const org = await this.prisma.organization.findUnique({
					where: { id: organizationId },
					select: { members: { select: { userId: true } } },
				});
				await Promise.all(
					(org?.members ?? []).map((member) =>
						this.redis.del(RedisKey.userOrganizations(member.userId)),
					),
				);
			}
		}
		return { received: true };
	}
}
