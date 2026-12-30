import { ForbiddenException, Injectable } from "@nestjs/common";
import { PrismaService } from "../../infrastructure/prisma/prisma.service";
import { SYSTEM_ROLE_IDS } from "./system-roles";

/** A user's place in one organization, and what their role allows there. */
export interface Membership {
	organizationId: string;
	roleId: string | null;
	/** The owner has every permission, whatever is stored for the role. */
	hasPermission(permission: string): boolean;
}

/**
 * The one place that decides whether a user belongs to an organization.
 * Routes and socket messages normally use it through OrganizationMemberGuard.
 * Call it directly where a guard cannot see the organization id: file uploads
 * (the body is parsed after guards run) and messages that name only a
 * conversation.
 */
@Injectable()
export class OrganizationAccessService {
	constructor(private readonly prisma: PrismaService) {}

	/** Returns the membership, or throws 403 if the user is not a member. */
	async getMembership(
		userId: string,
		organizationId: string,
	): Promise<Membership> {
		const member = await this.prisma.organizationMember.findUnique({
			where: { userId_organizationId: { userId, organizationId } },
			select: {
				role: {
					select: {
						id: true,
						permissions: { select: { permission: { select: { key: true } } } },
					},
				},
			},
		});
		if (!member) {
			throw new ForbiddenException({
				message: "You are not a member of this organization",
				error_code: "NOT_ORGANIZATION_MEMBER",
			});
		}

		const { role } = member;
		const isOwner = role?.id === SYSTEM_ROLE_IDS.OWNER;
		const permissions = new Set(role?.permissions.map((p) => p.permission.key));
		return {
			organizationId,
			roleId: role?.id ?? null,
			hasPermission: (permission) => isOwner || permissions.has(permission),
		};
	}
}
