import {
	BadRequestException,
	Injectable,
	NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { AdminAccessService } from "@/modules/admin/common/admin-access.service";
import { CreateRoleDto } from "@/modules/organization/role/dto/create-role.dto";
import { UpdateRoleDto } from "@/modules/organization/role/dto/update-role.dto";
import { ListRolesQueryDto } from "./dto/list-roles-query.dto";

@Injectable()
export class AdminRoleService {
	constructor(
		private prisma: PrismaService,
		private adminAccessService: AdminAccessService,
	) {}

	async listRoles(query?: ListRolesQueryDto) {
		const search = query?.search?.trim();
		const where: Record<string, unknown> = {};

		if (query?.type === "system") {
			where.isSystem = true;
		} else if (query?.type === "custom") {
			where.isSystem = false;
		}
		if (query?.scope) {
			where.scope = query.scope;
		}

		if (search) {
			where.OR = [
				{ name: { contains: search, mode: "insensitive" as const } },
				{ description: { contains: search, mode: "insensitive" as const } },
			];
		}

		const roles = await this.prisma.role.findMany({
			where,
			orderBy: [{ isSystem: "desc" }, { name: "asc" }],
			include: {
				organization: {
					select: { id: true, name: true },
				},
				permissions: {
					select: {
						permission: {
							select: {
								id: true,
								key: true,
								name: true,
								description: true,
								module: true,
							},
						},
					},
				},
				_count: {
					select: { members: true },
				},
			},
		});

		const items = roles.map(({ permissions, _count, ...role }) => ({
			...role,
			permissions: permissions.map((p) => p.permission),
			membersCount: _count.members,
		}));

		return {
			message: "Roles fetched successfully",
			data: { items },
		};
	}

	async listPermissions() {
		const permissions = await this.prisma.permission.findMany({
			orderBy: [{ module: "asc" }, { key: "asc" }],
			include: {
				roles: {
					select: {
						role: {
							select: {
								id: true,
								name: true,
								isSystem: true,
							},
						},
					},
				},
			},
		});

		const items = permissions.map(({ roles, ...permission }) => ({
			...permission,
			roles: roles.map((r) => r.role),
		}));

		return {
			message: "Permissions fetched successfully",
			data: { items },
		};
	}

	async createRole(dto: CreateRoleDto, callerId: string) {
		await this.adminAccessService.assertSuperadmin(callerId);
		if (dto.permissionIds?.length) {
			const count = await this.prisma.permission.count({
				where: { id: { in: dto.permissionIds } },
			});
			if (count !== dto.permissionIds.length) {
				throw new BadRequestException("One or more permissions do not exist");
			}
		}

		const role = await this.prisma.role.create({
			data: {
				name: dto.name,
				description: dto.description,
				isSystem: false,
				scope: "PLATFORM",
				permissions: {
					createMany: {
						data: dto.permissionIds.map((permissionId) => ({ permissionId })),
					},
				},
			},
			include: {
				organization: { select: { id: true, name: true } },
				permissions: {
					select: {
						permission: {
							select: {
								id: true,
								key: true,
								name: true,
								description: true,
								module: true,
							},
						},
					},
				},
				_count: { select: { members: true, platformUsers: true } },
			},
		});

		return {
			message: "Role created successfully",
			data: {
				...role,
				permissions: role.permissions.map((p) => p.permission),
				membersCount: role._count.members,
			},
		};
	}

	async updateRole(roleId: string, dto: UpdateRoleDto, callerId: string) {
		await this.adminAccessService.assertSuperadmin(callerId);
		const existing = await this.prisma.role.findUnique({
			where: { id: roleId },
		});
		if (!existing) {
			throw new NotFoundException("Role not found");
		}
		if (existing.scope !== "PLATFORM") {
			throw new BadRequestException("Only platform roles can be managed here");
		}
		if (existing.isSystem) {
			throw new BadRequestException("System roles cannot be modified");
		}

		if (dto.permissionIds) {
			const count = await this.prisma.permission.count({
				where: { id: { in: dto.permissionIds } },
			});
			if (count !== dto.permissionIds.length) {
				throw new BadRequestException("One or more permissions do not exist");
			}
		}

		const updated = await this.prisma.$transaction(async (tx) => {
			if (dto.permissionIds) {
				await tx.rolePermission.deleteMany({ where: { roleId } });
				if (dto.permissionIds.length > 0) {
					await tx.rolePermission.createMany({
						data: dto.permissionIds.map((permissionId) => ({
							roleId,
							permissionId,
						})),
					});
				}
			}

			return tx.role.update({
				where: { id: roleId },
				data: {
					...(dto.name ? { name: dto.name } : {}),
					...(dto.description !== undefined ? { description: dto.description } : {}),
				},
				include: {
					organization: { select: { id: true, name: true } },
					permissions: {
						select: {
							permission: {
								select: {
									id: true,
									key: true,
									name: true,
									description: true,
									module: true,
								},
							},
						},
					},
					_count: { select: { members: true } },
				},
			});
		});

		return {
			message: "Role updated successfully",
			data: {
				...updated,
				permissions: updated.permissions.map((p) => p.permission),
				membersCount: updated._count.members,
			},
		};
	}

	async deleteRole(roleId: string, callerId: string) {
		await this.adminAccessService.assertSuperadmin(callerId);
		const role = await this.prisma.role.findUnique({
			where: { id: roleId },
			include: { _count: { select: { members: true, platformUsers: true } } },
		});
		if (!role) {
			throw new NotFoundException("Role not found");
		}
		if (role.scope !== "PLATFORM") {
			throw new BadRequestException("Only platform roles can be managed here");
		}
		if (role.isSystem) {
			throw new BadRequestException("System roles cannot be deleted");
		}
		if (role._count.members > 0 || role._count.platformUsers > 0) {
			throw new BadRequestException(
				"Cannot delete a role that is assigned to users or organization members",
			);
		}

		await this.prisma.role.delete({ where: { id: roleId } });
		return { message: "Role deleted successfully" };
	}
}
