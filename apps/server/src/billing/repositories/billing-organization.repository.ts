import {
	ForbiddenException,
	Injectable,
	NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class OrganizationRepository {
	constructor(private readonly prisma: PrismaService) {}

	async findOrganizationAndMember(userId: string, organizationId?: string) {
		const resolvedId = await this.resolveOrganizationId(userId, organizationId);

		const member = await this.prisma.organizationMember.findUnique({
			where: {
				userId_organizationId: { userId, organizationId: resolvedId },
			},
		});

		if (!member) {
			throw new ForbiddenException({
				message: "You are not a member of this organization",
				error_code: "NOT_ORGANIZATION_MEMBER",
			});
		}

		const organization = await this.prisma.organization.findUnique({
			where: { id: resolvedId },
			include: { plan: true },
		});

		if (!organization) {
			throw new NotFoundException("Organization not found");
		}

		return { organization, member };
	}

	async countMembers(organizationId: string) {
		return this.prisma.organizationMember.count({
			where: { organizationId },
		});
	}

	async findPlanByVariantId(variantId: number) {
		const serialId = Math.ceil(variantId / 2);
		return this.prisma.plan.findFirst({
			where: { serialId, isActive: true },
		});
	}

	async findPlanBySlugOrId(planIdentifier: string) {
		return this.prisma.plan.findFirst({
			where: {
				OR: [{ id: planIdentifier }, { slug: planIdentifier }],
				isActive: true,
			},
		});
	}

	async findPlanByStripePriceId(stripePriceId: string) {
		return this.prisma.plan.findFirst({
			where: {
				OR: [
					{ stripeMonthlyPriceId: stripePriceId },
					{ stripeAnnualPriceId: stripePriceId },
				],
			},
		});
	}

	async findActivePlans() {
		return this.prisma.plan.findMany({
			where: { isActive: true },
			orderBy: { monthlyPrice: "asc" },
		});
	}

	async findPlanById(planId: string) {
		return this.prisma.plan.findFirst({
			where: { id: planId, isActive: true },
		});
	}

	async updateStripeCustomerId(
		organizationId: string,
		stripeCustomerId: string,
	) {
		return this.prisma.organization.update({
			where: { id: organizationId },
			data: { stripeCustomerId },
		});
	}

	private async resolveOrganizationId(
		userId: string,
		organizationId?: string,
	): Promise<string> {
		if (organizationId) return organizationId;

		const user = await this.prisma.user.findUnique({
			where: { id: userId },
			select: { lastOrgId: true },
		});

		return user?.lastOrgId ?? "";
	}
}
