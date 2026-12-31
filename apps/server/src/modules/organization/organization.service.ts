import { ForbiddenException, Inject, Injectable } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import type { Response } from "express";
import { setOrganizationCookie } from "@/common/auth/auth-cookies";
import { SYSTEM_ROLE_IDS } from "@/common/organization-access/system-roles";
import { appConfig } from "@/config";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { UserCacheService } from "@/shared/user-cache/user-cache.service";
import { CreateOrganizationDto } from "./dto/create-organization.dto";

/** Billing identifiers that members have no use for. */
const PRIVATE_ORGANIZATION_FIELDS = {
	stripeCustomerId: true,
	stripeSubscriptionId: true,
} as const;

@Injectable()
export class OrganizationService {
	constructor(
		private prisma: PrismaService,
		private userCache: UserCacheService,
		@Inject(appConfig.KEY) private readonly app: ConfigType<typeof appConfig>,
	) {}

	/**
	 * Creates an organization owned by the user and makes it their current one
	 * (lastOrgId marker and httpOnly cookie, same as switchOrganization).
	 */
	async create(
		createOrganizationDto: CreateOrganizationDto,
		userId: string,
		response: Response,
	) {
		const organization = await this.prisma.$transaction(async (tx) => {
			const { name, website, phone, industry } = createOrganizationDto;

			// Paid plans are only reached through Stripe Checkout.
			const defaultPlan = await tx.plan.findFirst({
				where: { isDefault: true, isActive: true },
				select: { id: true },
			});

			const org = await tx.organization.create({
				data: {
					name,
					website,
					phone,
					industry,
					planId: defaultPlan?.id,
				},
				omit: PRIVATE_ORGANIZATION_FIELDS,
			});

			await tx.organizationMember.create({
				data: {
					userId,
					organizationId: org.id,
					roleId: SYSTEM_ROLE_IDS.OWNER,
				},
			});

			await tx.user.update({
				where: { id: userId },
				data: { lastOrgId: org.id },
			});

			return org;
		});

		await this.userCache.deleteOrganizations(userId);
		// The cached profile carries lastOrgId
		await this.userCache.deleteProfile(userId);

		setOrganizationCookie(response, organization.id, this.app.isProduction);

		return {
			message: "Organization created successfully",
			success: true,
			statusCode: 201,
			data: organization,
		};
	}

	/**
	 * Verifies the user is a member of the given organization and, if so,
	 * switches the "current organization" by persisting it server-side in an
	 * httpOnly cookie (and updating the user's lastOrgId marker).
	 */
	async switchOrganization(
		userId: string,
		organizationId: string,
		response: Response,
	) {
		const membership = await this.prisma.organizationMember.findUnique({
			where: { userId_organizationId: { userId, organizationId } },
		});

		if (!membership) {
			throw new ForbiddenException({
				message: "You are not a member of this organization",
				error_code: "NOT_ORGANIZATION_MEMBER",
			});
		}

		await this.prisma.user.update({
			where: { id: userId },
			data: { lastOrgId: organizationId },
		});

		await this.userCache.deleteProfile(userId);

		setOrganizationCookie(response, organizationId, this.app.isProduction);

		const organization = await this.prisma.organization.findUnique({
			where: { id: organizationId },
			omit: PRIVATE_ORGANIZATION_FIELDS,
		});

		return {
			message: "Organization switched successfully",
			success: true,
			statusCode: 200,
			data: organization,
		};
	}

	async getMyOrganizations(userId: string) {
		const cached = await this.userCache.getOrganizations(userId);
		if (cached) {
			return {
				message: "Organizations fetched successfully",
				success: true,
				statusCode: 200,
				data: cached,
			};
		}

		const organizations = await this.prisma.organization.findMany({
			where: {
				members: {
					some: {
						userId,
					},
				},
			},
			omit: PRIVATE_ORGANIZATION_FIELDS,
			include: {
				members: {
					where: { userId },
					select: {
						joinedAt: true,
						user: {
							select: {
								id: true,
								firstName: true,
								lastName: true,
								email: true,
							},
						},
					},
				},
			},
		});

		await this.userCache.setOrganizations(userId, organizations);

		return {
			message: "Organizations fetched successfully",
			success: true,
			statusCode: 200,
			data: organizations,
		};
	}

	/** Members of one organization. The route's guard admits members only. */
	async getMembers(organizationId: string) {
		const members = await this.prisma.organizationMember.findMany({
			where: { organizationId },
			orderBy: { joinedAt: "asc" },
			select: {
				joinedAt: true,
				role: {
					select: {
						id: true,
						name: true,
						isSystem: true,
					},
				},
				team: {
					select: {
						id: true,
						name: true,
					},
				},
				user: {
					select: {
						id: true,
						firstName: true,
						lastName: true,
						email: true,
						profile: true,
					},
				},
			},
		});

		return {
			message: "Organization members fetched successfully",
			data: members,
		};
	}

	/** Active plans an organization can subscribe to. */
	async listPlans() {
		const plans = await this.prisma.plan.findMany({
			where: { isActive: true },
			orderBy: { monthlyPrice: "asc" },
		});

		return {
			message: "Plans fetched successfully",
			data: plans,
		};
	}
}
