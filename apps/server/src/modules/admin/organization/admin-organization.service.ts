import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { AdminAccessService } from "@/modules/admin/common/admin-access.service";
import { pagination } from "@/modules/admin/common/pagination";
import { ListAdminQueryDto } from "@/modules/admin/dto/list-admin-query.dto";
import { UserCacheService } from "@/shared/user-cache/user-cache.service";

@Injectable()
export class AdminOrganizationService {
	constructor(
		private prisma: PrismaService,
		private adminAccessService: AdminAccessService,
		private userCache: UserCacheService,
	) {}

	async updateOrganizationPlan(
		organizationId: string,
		planId: string | null,
		callerId: string,
	) {
		await this.adminAccessService.assertPermission(
			callerId,
			"admin.organizations.plan.write",
		);
		const organization = await this.prisma.organization.findUnique({
			where: { id: organizationId },
		});
		if (!organization) throw new NotFoundException("Organization not found");
		if (planId) {
			const plan = await this.prisma.plan.findFirst({
				where: { id: planId, isActive: true },
			});
			if (!plan) throw new NotFoundException("Active plan not found");
		}
		const updated = await this.prisma.organization.update({
			where: { id: organizationId },
			data: planId
				? { plan: { connect: { id: planId } } }
				: { plan: { disconnect: true } },
			include: { plan: true },
		});

		const members = await this.prisma.organizationMember.findMany({
			where: { organizationId },
			select: { userId: true },
		});
		await Promise.all(
			members.map(({ userId }) => this.userCache.deleteOrganizations(userId)),
		);

		return { message: "Organization plan updated successfully", data: updated };
	}

	async getOrganizationSubscription(organizationId: string, callerId: string) {
		await this.adminAccessService.assertPermission(
			callerId,
			"admin.organizations.subscription.read",
		);
		const organization = await this.prisma.organization.findUnique({
			where: { id: organizationId },
			select: {
				id: true,
				name: true,
				planId: true,
				plan: true,
				stripeCustomerId: true,
				stripeSubscriptionId: true,
				subscriptionStatus: true,
				subscriptionPeriodEnd: true,
			},
		});
		if (!organization) throw new NotFoundException("Organization not found");
		return { message: "Subscription fetched successfully", data: organization };
	}

	async listOrganizations(query: ListAdminQueryDto) {
		const { page, limit, skip } = pagination(query.page, query.limit);
		const search = query.search?.trim();

		const where = search
			? {
					OR: [
						{ name: { contains: search, mode: "insensitive" as const } },
						{ website: { contains: search, mode: "insensitive" as const } },
						{ industry: { contains: search, mode: "insensitive" as const } },
					],
				}
			: {};

		const [items, total] = await this.prisma.$transaction([
			this.prisma.organization.findMany({
				where,
				orderBy: { createdAt: "desc" },
				skip,
				take: limit,
				select: {
					id: true,
					name: true,
					website: true,
					phone: true,
					industry: true,
					plan: true,
					isActive: true,
					createdAt: true,
					updatedAt: true,
					_count: {
						select: {
							members: true,
							visitors: true,
							conversations: true,
							teams: true,
						},
					},
				},
			}),
			this.prisma.organization.count({ where }),
		]);

		return {
			message: "Organizations fetched successfully",
			data: items,
			pagination: {
				page,
				page_size: limit,
				total,
				total_pages: Math.ceil(total / limit),
				has_next: page < Math.ceil(total / limit),
				has_previous: page > 1,
			},
		};
	}
}
