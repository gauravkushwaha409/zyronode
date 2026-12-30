import {
	ForbiddenException,
	Inject,
	Injectable,
	NotFoundException,
} from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import type { Response } from "express";
import { SYSTEM_ROLE_IDS } from "../../common/organization-access/system-roles";
import { appConfig } from "../../config";
import { PrismaService } from "../../infrastructure/prisma/prisma.service";
import { RedisKey } from "../../infrastructure/redis/redis.keys";
import { RedisService } from "../../infrastructure/redis/redis.service";
import { CreateOrganizationDto } from "./dto/create-organization.dto";
import { UpdateOrganizationDto } from "./dto/update-organization.dto";
import { UpdateSubscriptionDto } from "./dto/update-subscription.dto";

const CURRENT_ORG_COOKIE = "organization";
const COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const USER_ORGANIZATIONS_TTL_SECONDS = 5 * 60; // 5 minutes

@Injectable()
export class OrganizationService {
	constructor(
		private prisma: PrismaService,
		private redis: RedisService,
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
			const { name, website, phone, industry, planId } = createOrganizationDto;

			// If no planId provided, assign the default plan
			let finalPlanId = planId;
			if (!finalPlanId) {
				const defaultPlan = await tx.plan.findFirst({
					where: { isDefault: true, isActive: true },
				});
				if (defaultPlan) {
					finalPlanId = defaultPlan.id;
				}
			}

			const org = await tx.organization.create({
				data: {
					name,
					website,
					phone,
					industry,
					...(finalPlanId && { plan: { connect: { id: finalPlanId } } }),
				},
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

		await this.redis.del(RedisKey.userOrganizations(userId));

		this.setCurrentOrganizationCookie(response, organization.id);

		return {
			message: "Organization created successfully",
			success: true,
			statusCode: 201,
			data: organization,
		};
	}

	private setCurrentOrganizationCookie(
		response: Response,
		organizationId: string,
	) {
		response.cookie(CURRENT_ORG_COOKIE, organizationId, {
			httpOnly: true,
			secure: this.app.isProduction,
			sameSite: "lax",
			maxAge: COOKIE_MAX_AGE_MS,
		});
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

		await this.redis.del(RedisKey.userProfile(userId));

		this.setCurrentOrganizationCookie(response, organizationId);

		const organization = await this.prisma.organization.findUnique({
			where: { id: organizationId },
		});

		return {
			message: "Organization switched successfully",
			success: true,
			statusCode: 200,
			data: organization,
		};
	}

	findAll() {
		return `This action returns all organization`;
	}

	findOne(id: number) {
		return `This action returns a #${id} organization`;
	}

	update(id: number, updateOrganizationDto: UpdateOrganizationDto) {
		return `This action updates a #${id} organization`;
	}

	remove(id: number) {
		return `This action removes a #${id} organization`;
	}

	async getMyOrganizations(userId: string) {
		const cached = await this.redis.get(RedisKey.userOrganizations(userId));
		if (cached) {
			return {
				message: "Organizations fetched successfully",
				success: true,
				statusCode: 200,
				data: JSON.parse(cached),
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

		if (!organizations.length) {
			throw new NotFoundException("No organizations found");
		}

		await this.redis.set(
			RedisKey.userOrganizations(userId),
			JSON.stringify(organizations),
			USER_ORGANIZATIONS_TTL_SECONDS,
		);

		return {
			message: "Organizations fetched successfully",
			success: true,
			statusCode: 200,
			data: organizations,
		};
	}

	/**
	 * Members of one organization. The caller must be a member themselves,
	 * so this cannot be used to enumerate another tenant's users.
	 */
	async getMembers(organizationId: string, userId: string) {
		const callerMembership = await this.prisma.organizationMember.findUnique({
			where: { userId_organizationId: { userId, organizationId } },
		});
		if (!callerMembership) {
			throw new ForbiddenException({
				message: "You are not a member of this organization",
				error_code: "NOT_ORGANIZATION_MEMBER",
			});
		}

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

	async getSubscription(organizationId: string, userId: string) {
		await this.assertMembership(organizationId, userId);

		const organization = await this.prisma.organization.findUnique({
			where: { id: organizationId },
			select: {
				id: true,
				name: true,
				planId: true,
				plan: true,
				stripeCustomerId: true,
				subscriptionStatus: true,
				subscriptionPeriodEnd: true,
			},
		});
		if (!organization) {
			throw new NotFoundException({
				message: "Organization not found",
				error_code: "ORGANIZATION_NOT_FOUND",
			});
		}

		return {
			message: "Subscription fetched successfully",
			data: organization,
		};
	}

	/**
	 * Changes the organization's plan. Only the organization owner may do
	 * this because it has billing implications for the whole tenant.
	 */
	async updateSubscription(
		organizationId: string,
		dto: UpdateSubscriptionDto,
		userId: string,
	) {
		const membership = await this.assertMembership(organizationId, userId);
		if (membership.roleId !== SYSTEM_ROLE_IDS.OWNER) {
			throw new ForbiddenException({
				message: "Only the organization owner can change the subscription plan",
				error_code: "NOT_ORGANIZATION_OWNER",
			});
		}

		const plan = await this.prisma.plan.findFirst({
			where: { id: dto.planId, isActive: true },
		});
		if (!plan) {
			throw new NotFoundException({
				message: "Plan not found",
				error_code: "PLAN_NOT_FOUND",
			});
		}

		throw new ForbiddenException({
			message: "Subscriptions must be changed through Stripe Checkout",
			error_code: "STRIPE_CHECKOUT_REQUIRED",
		});
	}

	private async assertMembership(organizationId: string, userId: string) {
		const membership = await this.prisma.organizationMember.findUnique({
			where: { userId_organizationId: { userId, organizationId } },
		});
		if (!membership) {
			throw new ForbiddenException({
				message: "You are not a member of this organization",
				error_code: "NOT_ORGANIZATION_MEMBER",
			});
		}
		return membership;
	}
}
