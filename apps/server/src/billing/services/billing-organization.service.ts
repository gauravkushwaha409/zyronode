import {
	BadRequestException,
	ForbiddenException,
	Injectable,
} from "@nestjs/common";
import { Plan } from "../../generated/prisma/client";
import { PrismaService } from "../../prisma/prisma.service";
import { SYSTEM_ROLE_IDS } from "../../role/role.constants";
import {
	PlanInterval,
	PricedPlan,
	planVariantInterval,
	pricedPlanInterval,
	priceIdOf,
	StripePriceRef,
} from "../plan-variant";
import { OrganizationRepository } from "../repositories/billing-organization.repository";

@Injectable()
export class BillingOrganizationService {
	constructor(
		private prisma: PrismaService,
		private organizationRepository: OrganizationRepository,
	) {}

	/**
	 * The billing-subscription routes have no organization in the path: the
	 * active workspace comes from the `organization` cookie, then the user's
	 * last organization.
	 */
	async resolveActiveOrganizationId(
		userId: string,
		organizationId: string | undefined,
	): Promise<string> {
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

	async getMemberOrganization(userId: string, organizationId?: string) {
		return this.organizationRepository.findOrganizationAndMember(
			userId,
			organizationId,
		);
	}

	/** Only the owner may change billing. */
	async getOwnerOrganization(userId: string, organizationId?: string) {
		const { organization, member } = await this.getMemberOrganization(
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

	async getOrganizationMemberCount(organizationId: string) {
		return this.organizationRepository.countMembers(organizationId);
	}

	async resolvePlanVariant(
		planId: string | number,
	): Promise<{ plan: Plan; interval: PlanInterval } | null> {
		if (typeof planId === "number") {
			const interval = planVariantInterval(planId);
			const plan = await this.organizationRepository.findPlanByVariantId(planId);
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
		const plan = await this.organizationRepository.findPlanBySlugOrId(slug);
		return plan ? { plan, interval } : null;
	}

	getStripePriceIdForPlan(plan: Plan, interval: PlanInterval) {
		return interval === "annually"
			? plan.stripeAnnualPriceId
			: plan.stripeMonthlyPriceId;
	}

	/** The plan and interval a Stripe price sells, if it is one of ours. */
	async resolvePlanFromStripePrice(
		price: StripePriceRef,
	): Promise<PricedPlan | null> {
		const priceId = priceIdOf(price);
		const plan = priceId ? await this.findPlanByStripePriceId(priceId) : null;
		return plan ? { plan, interval: pricedPlanInterval(plan, price) } : null;
	}

	async findPlanByStripePriceId(stripePriceId: string): Promise<Plan | null> {
		return this.organizationRepository.findPlanByStripePriceId(stripePriceId);
	}
}
