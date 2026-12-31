import {
	BadRequestException,
	ConflictException,
	ForbiddenException,
	Injectable,
	NotFoundException,
} from "@nestjs/common";
import type { Membership } from "@/common/organization-access/organization-access.service";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { SseKey } from "@/infrastructure/sse/keys";
import { SseService } from "@/infrastructure/sse/sse.service";
import { WebsocketService } from "@/infrastructure/websocket/websocket.service";
import { AGENT_ROOMS } from "@/shared/widget-events/agent-rooms";
import { CreateRoleDto } from "./dto/create-role.dto";
import { UpdateRoleDto } from "./dto/update-role.dto";

const ROLE_INCLUDE = {
	permissions: {
		select: {
			permission: {
				select: {
					id: true,
					key: true,
					name: true,
					module: true,
				},
			},
		},
	},
	_count: { select: { members: true } },
} as const;

const SYSTEM_ROLE_IMMUTABLE = "System roles cannot be modified";

@Injectable()
export class RoleService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly sse: SseService,
		private readonly websocket: WebsocketService,
	) {}

	async listRoles(organizationId: string) {
		const roles = await this.prisma.role.findMany({
			where: {
				OR: [{ organizationId }, { organizationId: null, scope: "ORGANIZATION" }],
			},
			orderBy: [{ isSystem: "asc" }, { name: "asc" }],
			include: ROLE_INCLUDE,
		});

		return roles.map(({ permissions, _count, ...role }) => ({
			...role,
			permissions: permissions.map((p) => p.permission),
			membersCount: _count.members,
		}));
	}

	async listPermissions() {
		return this.prisma.permission.findMany({
			orderBy: [{ module: "asc" }, { name: "asc" }],
			select: {
				id: true,
				key: true,
				name: true,
				description: true,
				module: true,
			},
		});
	}

	async createRole(
		organizationId: string,
		membership: Membership,
		dto: CreateRoleDto,
	) {
		await this.assertCanGrant(membership, dto.permissionIds);

		const role = await this.prisma.role.create({
			data: {
				name: dto.name,
				description: dto.description,
				organizationId,
				scope: "ORGANIZATION",
				permissions: {
					createMany: {
						data: dto.permissionIds.map((permissionId) => ({ permissionId })),
					},
				},
			},
			include: ROLE_INCLUDE,
		});

		return this.flatten(role);
	}

	async updateRole(
		organizationId: string,
		membership: Membership,
		roleId: string,
		dto: UpdateRoleDto,
	) {
		const existing = await this.findEditableRole(roleId, organizationId);
		if (dto.permissionIds) {
			await this.assertCanGrant(
				membership,
				dto.permissionIds,
				existing.permissions.map((p) => p.permissionId),
			);
		}

		const role = await this.prisma.role.update({
			where: { id: existing.id },
			data: {
				name: dto.name,
				description: dto.description,
				...(dto.permissionIds && {
					permissions: {
						deleteMany: {},
						createMany: {
							data: dto.permissionIds.map((permissionId) => ({ permissionId })),
						},
					},
				}),
			},
			include: ROLE_INCLUDE,
		});

		// Live updates follow the permissions read at connect time, so agents
		// with this role must reconnect.
		if (dto.permissionIds) {
			const roleKey = SseKey.role(organizationId, role.id);
			this.sse.disconnect([roleKey]);

			const canReadInbox = role.permissions.some(
				({ permission }) => permission.key === AGENT_ROOMS.inbox,
			);
			if (!canReadInbox)
				this.websocket.removeFromRoom(roleKey, SseKey.org(organizationId));
		}

		return this.flatten(role);
	}

	async deleteRole(organizationId: string, roleId: string) {
		const existing = await this.findEditableRole(roleId, organizationId);

		const membersCount = await this.prisma.organizationMember.count({
			where: { roleId: existing.id },
		});
		if (membersCount > 0) {
			throw new ConflictException({
				message: "Role is assigned to members and cannot be deleted",
				error_code: "ROLE_IN_USE",
			});
		}

		await this.prisma.role.delete({ where: { id: existing.id } });
		return { id: existing.id };
	}

	/**
	 * A custom, organization-scoped role. System and cross-tenant roles are
	 * rejected so one organization can never mutate another's — or the
	 * platform's — roles.
	 */
	private async findEditableRole(roleId: string, organizationId: string) {
		const role = await this.prisma.role.findUnique({
			where: { id: roleId },
			select: {
				id: true,
				isSystem: true,
				organizationId: true,
				permissions: { select: { permissionId: true } },
			},
		});
		if (!role || role.organizationId !== organizationId) {
			throw new NotFoundException({
				message: "Role not found",
				error_code: "ROLE_NOT_FOUND",
			});
		}
		if (role.isSystem) {
			throw new ForbiddenException({
				message: SYSTEM_ROLE_IMMUTABLE,
				error_code: "SYSTEM_ROLE_IMMUTABLE",
			});
		}
		return role;
	}

	/**
	 * Members can only add permissions that they hold themselves. Without this,
	 * anyone who may edit roles could give their own role full access.
	 */
	private async assertCanGrant(
		membership: Membership,
		permissionIds: string[],
		alreadyGranted: string[] = [],
	) {
		const permissions = await this.prisma.permission.findMany({
			where: { id: { in: permissionIds } },
			select: { id: true, key: true },
		});
		if (permissions.length !== permissionIds.length) {
			throw new BadRequestException({
				message: "One or more permission ids are invalid",
				error_code: "INVALID_PERMISSION_IDS",
			});
		}
		const isRefused = permissions.some(
			({ id, key }) =>
				!alreadyGranted.includes(id) && !membership.hasPermission(key),
		);
		if (isRefused) {
			throw new ForbiddenException({
				message: "You can only grant permissions that you have yourself",
				error_code: "PERMISSION_NOT_HELD",
			});
		}
	}

	private flatten(role: {
		permissions: {
			permission: { id: string; key: string; name: string; module: string };
		}[];
		_count: { members: number };
	}) {
		return {
			...role,
			permissions: role.permissions.map((p) => p.permission),
			membersCount: role._count.members,
		};
	}
}
