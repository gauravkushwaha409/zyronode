import {
	BadRequestException,
	ForbiddenException,
	Injectable,
	NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { pagination } from "@/modules/admin/common/pagination";
import { ListAdminQueryDto } from "@/modules/admin/dto/list-admin-query.dto";
import { UserCacheService } from "@/shared/user-cache/user-cache.service";

@Injectable()
export class AdminUserService {
	constructor(
		private prisma: PrismaService,
		private userCache: UserCacheService,
	) {}

	async listUsers(query: ListAdminQueryDto) {
		const { page, limit, skip } = pagination(query.page, query.limit);
		const search = query.search?.trim();

		const where = search
			? {
					OR: [
						{ email: { contains: search, mode: "insensitive" as const } },
						{ firstName: { contains: search, mode: "insensitive" as const } },
						{ lastName: { contains: search, mode: "insensitive" as const } },
					],
				}
			: {};

		const [items, total] = await this.prisma.$transaction([
			this.prisma.user.findMany({
				where,
				orderBy: { createdAt: "desc" },
				skip,
				take: limit,
				select: {
					id: true,
					email: true,
					firstName: true,
					lastName: true,
					profile: true,
					platformRole: {
						select: { id: true, name: true, isSystem: true, scope: true },
					},
					isEmailVerified: true,
					isOnboarded: true,
					createdAt: true,
					updatedAt: true,
					lastOrg: { select: { id: true, name: true } },
					_count: { select: { organizations: true } },
				},
			}),
			this.prisma.user.count({ where }),
		]);

		return {
			message: "Users fetched successfully",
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

	async listPlatformStaff() {
		const users = await this.prisma.user.findMany({
			where: { platformRoleId: { not: null } },
			orderBy: { createdAt: "desc" },
			select: {
				id: true,
				email: true,
				firstName: true,
				lastName: true,
				profile: true,
				platformRole: {
					select: { id: true, name: true, isSystem: true, scope: true },
				},
				createdAt: true,
				updatedAt: true,
				_count: {
					select: {
						organizations: true,
					},
				},
			},
		});

		return {
			message: "Platform staff fetched successfully",
			data: { items: users },
		};
	}

	async updateUserPlatformRole(
		userId: string,
		roleId: string | null,
		callerId: string,
	) {
		const caller = await this.prisma.user.findUnique({
			where: { id: callerId },
			select: { platformRole: { select: { name: true } } },
		});
		if (caller?.platformRole?.name.toLowerCase() !== "superadmin") {
			throw new ForbiddenException("Only SUPER_ADMIN can manage platform roles");
		}
		const role = roleId
			? await this.prisma.role.findUnique({
					where: { id: roleId },
					select: { name: true, scope: true },
				})
			: null;
		if (roleId && role?.scope !== "PLATFORM") {
			throw new BadRequestException("The selected role is not a platform role");
		}

		const targetUser = await this.prisma.user.findUnique({
			where: { id: userId },
			select: { id: true, platformRole: { select: { name: true } } },
		});
		if (!targetUser) {
			throw new NotFoundException("User not found");
		}

		if (userId === callerId && role?.name.toLowerCase() !== "superadmin") {
			const superadminCount = await this.prisma.user.count({
				where: {
					platformRole: { name: { equals: "superadmin", mode: "insensitive" } },
				},
			});
			if (superadminCount <= 1) {
				throw new BadRequestException("Cannot demote the last superadmin");
			}
		}

		const updated = await this.prisma.user.update({
			where: { id: userId },
			data: { platformRoleId: roleId },
			select: {
				id: true,
				email: true,
				firstName: true,
				lastName: true,
				platformRole: {
					select: { id: true, name: true, isSystem: true, scope: true },
				},
				updatedAt: true,
			},
		});

		await this.userCache.deleteProfile(userId);

		return {
			message: "Platform role updated successfully",
			data: updated,
		};
	}
}
