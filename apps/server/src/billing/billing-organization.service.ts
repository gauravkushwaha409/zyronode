import {
	BadRequestException,
	ForbiddenException,
	Injectable,
	NotFoundException,
} from "@nestjs/common";
import type { Plan } from "../generated/prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { SYSTEM_ROLE_IDS } from "../role/role.constants";
import {
	type PlanInterval,
	type PricedPlan,
	priceIdOf,
	pricedPlanInterval,
	planVariantInterval,
	type StripePriceRef,
} from "./plan-variant";

@Injectable()
export class BillingOrganizationService {
	constructor(private prisma: PrismaService) {}

	/**
	 * The billing-subscription routes have no organization in the path: the
	 * active workspace comes from the `organization` cookie, then the user's
	 * last organization.
	 */
	async resolveOrganizationId(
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
	async memberOrganization(userId: string, organizationId?: string) {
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
	async ownerOrganization(userId: string, organizationId?: string) {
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

	memberCount(organizationId: string) {
		return this.prisma.organizationMember.count({ where: { organizationId } });
	}

	async findPlanVariant(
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

	planPriceId(plan: Plan, interval: PlanInterval) {
		return interval === "annually"
			? plan.stripeAnnualPriceId
			: plan.stripeMonthlyPriceId;
	}

	/** The plan and interval a Stripe price sells, if it is one of ours. */
	async pricedPlan(price: StripePriceRef): Promise<PricedPlan | null> {
		const priceId = priceIdOf(price);
		const plan = priceId ? await this.planForPrice(priceId) : null;
		return plan ? { plan, interval: pricedPlanInterval(plan, price) } : null;
	}

	planForPrice(priceId: string): Promise<Plan | null> {
		return this.prisma.plan.findFirst({
			where: {
				OR: [{ stripeMonthlyPriceId: priceId }, { stripeAnnualPriceId: priceId }],
			},
		});
	}
}
