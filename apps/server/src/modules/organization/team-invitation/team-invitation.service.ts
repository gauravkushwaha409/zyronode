import {
	BadRequestException,
	ConflictException,
	ForbiddenException,
	GoneException,
	Inject,
	Injectable,
	Logger,
	NotFoundException,
	ServiceUnavailableException,
} from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import type { Response } from "express";
import { setOrganizationCookie } from "@/common/auth/auth-cookies";
import type { Membership } from "@/common/organization-access/organization-access.service";
import { SYSTEM_ROLE_IDS } from "@/common/organization-access/system-roles";
import type { CurrentDbUserRecord } from "@/common/pipes/load-user.pipe";
import { appConfig } from "@/config";
import { Prisma } from "@/generated/prisma/client";
import { EmailService } from "@/infrastructure/email/email.service";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { UserCacheService } from "@/shared/user-cache/user-cache.service";
import { CreateTeamInvitationDto } from "./dto/create-team-invitation.dto";

const INVITATION_TTL_DAYS = 7;

const INVITATION_INCLUDE = {
	team: { select: { id: true, name: true } },
	role: { select: { id: true, name: true } },
	invitedBy: {
		select: {
			id: true,
			firstName: true,
			lastName: true,
			email: true,
		},
	},
} as const;

@Injectable()
export class TeamInvitationService {
	private readonly logger = new Logger(TeamInvitationService.name);

	constructor(
		private readonly prisma: PrismaService,
		private readonly email: EmailService,
		private readonly userCache: UserCacheService,
		@Inject(appConfig.KEY) private readonly app: ConfigType<typeof appConfig>,
	) {}

	async listInvitations(organizationId: string) {
		const invitations = await this.prisma.teamInvitation.findMany({
			where: { organizationId },
			orderBy: { createdAt: "desc" },
			include: INVITATION_INCLUDE,
			omit: { token: true },
		});

		return invitations.map((invitation) => ({
			...invitation,
			status:
				invitation.status === "PENDING" && this.isExpired(invitation)
					? "EXPIRED"
					: invitation.status,
		}));
	}

	async createInvitation(
		organizationId: string,
		userId: string,
		membership: Membership,
		dto: CreateTeamInvitationDto,
	) {
		const email = dto.email.toLowerCase();

		if (dto.roleId) {
			await this.assertCanAssignRole(organizationId, membership, dto.roleId);
		}
		if (dto.teamId) {
			await this.assertTeamInOrganization(organizationId, dto.teamId);
		}
		await this.assertNotMember(organizationId, email);
		await this.assertMemberLimit(this.prisma, organizationId);

		// An expired invitation must not block a new one.
		await this.prisma.teamInvitation.updateMany({
			where: {
				organizationId,
				email,
				status: "PENDING",
				expiresAt: { lte: new Date() },
			},
			data: { status: "EXPIRED" },
		});
		const existingPending = await this.prisma.teamInvitation.findFirst({
			where: { organizationId, email, status: "PENDING" },
			select: { id: true },
		});
		if (existingPending) {
			throw new ConflictException({
				message: "An invitation for this email is already pending",
				error_code: "INVITATION_ALREADY_PENDING",
			});
		}

		const { token, organization, ...invitation } =
			await this.prisma.teamInvitation.create({
				data: {
					organizationId,
					email,
					invitedById: userId,
					roleId: dto.roleId,
					teamId: dto.teamId,
					expiresAt: new Date(
						Date.now() + INVITATION_TTL_DAYS * 24 * 60 * 60 * 1000,
					),
				},
				include: {
					...INVITATION_INCLUDE,
					organization: { select: { name: true } },
				},
			});

		try {
			await this.email.sendTeamInvitation(email, {
				organizationName: organization.name,
				inviterName: this.displayName(invitation.invitedBy),
				acceptUrl: `${this.app.appUrl}/invitation?token=${token}`,
				expiresInDays: INVITATION_TTL_DAYS,
			});
		} catch (error) {
			this.logger.error(
				`Failed to send invitation email: ${(error as Error).message}`,
			);
			// Nobody has the link, so keeping it would only block a retry.
			await this.prisma.teamInvitation.delete({ where: { id: invitation.id } });
			throw new ServiceUnavailableException({
				message: "Could not send the invitation email. Please try again.",
				error_code: "INVITATION_EMAIL_FAILED",
			});
		}

		return invitation;
	}

	async revokeInvitation(organizationId: string, invitationId: string) {
		const existing = await this.prisma.teamInvitation.findUnique({
			where: { id: invitationId },
			select: { organizationId: true },
		});
		if (!existing || existing.organizationId !== organizationId) {
			throw this.notFound();
		}

		// Checks the status in the write, so it cannot undo an acceptance.
		const { count } = await this.prisma.teamInvitation.updateMany({
			where: { id: invitationId, status: "PENDING" },
			data: { status: "REVOKED" },
		});
		if (count === 0) {
			throw new ConflictException({
				message: "Only pending invitations can be revoked",
				error_code: "INVITATION_NOT_PENDING",
			});
		}
		return { id: invitationId };
	}

	/** What the invitation page shows. The token is the only credential. */
	async previewInvitation(token: string) {
		const invitation = await this.findByToken(token);
		this.assertOpen(invitation);

		return {
			email: invitation.email,
			organization: invitation.organization,
			role: invitation.role,
			team: invitation.team,
			inviterName: this.displayName(invitation.invitedBy),
			expiresAt: invitation.expiresAt,
		};
	}

	/**
	 * Adds the user to the organization and makes it their current one. The
	 * link alone is not enough: it must be used by the invited email address.
	 */
	async acceptInvitation(
		token: string,
		user: CurrentDbUserRecord,
		response: Response,
	) {
		const invitation = await this.findByToken(token);
		if (user.email.toLowerCase() !== invitation.email) {
			throw new ForbiddenException({
				message: "This invitation was sent to a different email address",
				error_code: "INVITATION_EMAIL_MISMATCH",
			});
		}
		if (!user.isEmailVerified) {
			throw new ForbiddenException({
				message: "Verify your email address before you accept the invitation",
				error_code: "EMAIL_UNVERIFIED",
			});
		}
		this.assertOpen(invitation);

		const { organizationId } = invitation;
		try {
			await this.prisma.$transaction(async (tx) => {
				// Accepts in one organization run one at a time, so that two of them
				// cannot both take the last seat or use the same invitation.
				await tx.$queryRaw`SELECT id FROM organizations WHERE id = ${organizationId} FOR UPDATE`;

				const { count } = await tx.teamInvitation.updateMany({
					where: { id: invitation.id, status: "PENDING" },
					data: { status: "ACCEPTED" },
				});
				if (count === 0) throw this.notPending();

				await this.assertMemberLimit(tx, organizationId);
				// Read again: the role or team can be deleted before the lock.
				const { roleId, teamId } = await tx.teamInvitation.findUniqueOrThrow({
					where: { id: invitation.id },
					select: { roleId: true, teamId: true },
				});
				await tx.organizationMember.create({
					data: { userId: user.id, organizationId, roleId, teamId },
				});
				await tx.user.update({
					where: { id: user.id },
					data: { lastOrgId: organizationId },
				});
			});
		} catch (error) {
			if (
				error instanceof Prisma.PrismaClientKnownRequestError &&
				error.code === "P2002"
			) {
				throw new ConflictException({
					message: "You are already a member of this organization",
					error_code: "ALREADY_MEMBER",
				});
			}
			throw error;
		}

		await this.userCache.deleteOrganizations(user.id);
		// The cached profile carries lastOrgId
		await this.userCache.deleteProfile(user.id);
		setOrganizationCookie(response, organizationId, this.app.isProduction);

		return { organizationId };
	}

	private async findByToken(token: string) {
		const invitation = await this.prisma.teamInvitation.findUnique({
			where: { token },
			include: {
				...INVITATION_INCLUDE,
				organization: { select: { id: true, name: true } },
			},
		});
		if (!invitation) throw this.notFound();
		return invitation;
	}

	private assertOpen(invitation: { status: string; expiresAt: Date | null }) {
		if (invitation.status === "EXPIRED" || this.isExpired(invitation)) {
			throw new GoneException({
				message: "This invitation has expired. Ask for a new one.",
				error_code: "INVITATION_EXPIRED",
			});
		}
		if (invitation.status !== "PENDING") throw this.notPending();
	}

	/**
	 * Inviters can only hand out roles that are not stronger than their own.
	 * Only an owner can invite another owner.
	 */
	private async assertCanAssignRole(
		organizationId: string,
		membership: Membership,
		roleId: string,
	) {
		const role = await this.prisma.role.findUnique({
			where: { id: roleId },
			select: {
				id: true,
				organizationId: true,
				scope: true,
				permissions: { select: { permission: { select: { key: true } } } },
			},
		});
		if (
			!role ||
			role.scope !== "ORGANIZATION" ||
			(role.organizationId !== null && role.organizationId !== organizationId)
		) {
			throw new BadRequestException({
				message: "Role is not available in this organization",
				error_code: "INVALID_ROLE",
			});
		}

		const isAllowed =
			role.id === SYSTEM_ROLE_IDS.OWNER
				? membership.roleId === SYSTEM_ROLE_IDS.OWNER
				: role.permissions.every(({ permission }) =>
						membership.hasPermission(permission.key),
					);
		if (!isAllowed) {
			throw new ForbiddenException({
				message: "You cannot give a role with more access than your own",
				error_code: "PERMISSION_NOT_HELD",
			});
		}
	}

	private async assertTeamInOrganization(
		organizationId: string,
		teamId: string,
	) {
		const team = await this.prisma.team.findUnique({
			where: { id: teamId },
			select: { organizationId: true },
		});
		if (team?.organizationId !== organizationId) {
			throw new BadRequestException({
				message: "Team is not available in this organization",
				error_code: "INVALID_TEAM",
			});
		}
	}

	private async assertNotMember(organizationId: string, email: string) {
		// Sign-up keeps the letter case of an email. The insensitive filter is an
		// ILIKE, where `_` matches any character, so compare the results again.
		const candidates = await this.prisma.organizationMember.findMany({
			where: {
				organizationId,
				user: { email: { equals: email, mode: "insensitive" } },
			},
			select: { user: { select: { email: true } } },
		});
		if (candidates.some(({ user }) => user.email.toLowerCase() === email)) {
			throw new ConflictException({
				message: "This email is already a member of the organization",
				error_code: "ALREADY_MEMBER",
			});
		}
	}

	private async assertMemberLimit(
		client: Prisma.TransactionClient,
		organizationId: string,
	) {
		const { plan, _count } = await client.organization.findUniqueOrThrow({
			where: { id: organizationId },
			select: {
				plan: { select: { maxMembers: true } },
				_count: { select: { members: true } },
			},
		});
		const maxMembers = plan?.maxMembers ?? null;
		if (maxMembers !== null && _count.members >= maxMembers) {
			throw new ForbiddenException({
				message: "This organization has reached the member limit of its plan",
				error_code: "MEMBER_LIMIT_REACHED",
			});
		}
	}

	private isExpired({ expiresAt }: { expiresAt: Date | null }) {
		return expiresAt !== null && expiresAt.getTime() <= Date.now();
	}

	private displayName(
		user: {
			firstName: string | null;
			lastName: string | null;
			email: string;
		} | null,
	): string | null {
		if (!user) return null;
		return (
			[user.firstName, user.lastName].filter(Boolean).join(" ") || user.email
		);
	}

	private notFound() {
		return new NotFoundException({
			message: "Invitation not found",
			error_code: "INVITATION_NOT_FOUND",
		});
	}

	private notPending() {
		return new ConflictException({
			message: "This invitation was already used or revoked",
			error_code: "INVITATION_NOT_PENDING",
		});
	}
}
