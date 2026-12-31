import {
	Body,
	Controller,
	Get,
	HttpCode,
	Param,
	Patch,
	Post,
	UseGuards,
} from "@nestjs/common";
import {
	ApiBearerAuth,
	ApiOperation,
	ApiParam,
	ApiResponse,
	ApiTags,
} from "@nestjs/swagger";
import { OrganizationIdFrom } from "@/common/decorator/metadata/organization-id-from.decorator";
import { RequirePermission } from "@/common/decorator/metadata/require-permission.decorator";
import { CurrentMembership } from "@/common/decorator/param/current-membership.decorator";
import { CurrentUser } from "@/common/decorator/param/current-user.decorator";
import { JwtAuthGuard } from "@/common/gaurds/jwt-auth.guard";
import { OrganizationMemberGuard } from "@/common/gaurds/organization-member.guard";
import type { Membership } from "@/common/organization-access/organization-access.service";
import { CreateTeamInvitationDto } from "./dto/create-team-invitation.dto";
import { TeamInvitationEntity } from "./entities/team-invitation.entity";
import { TeamInvitationService } from "./team-invitation.service";

@ApiTags("Team Invitations")
@Controller("organizations/:organizationId/team-invitations")
@UseGuards(JwtAuthGuard, OrganizationMemberGuard)
@OrganizationIdFrom("param")
@ApiBearerAuth()
export class TeamInvitationController {
	constructor(private readonly teamInvitationService: TeamInvitationService) {}

	@Get()
	@RequirePermission("team.invitations.read")
	@ApiOperation({ summary: "List organization team invitations" })
	@ApiParam({ name: "organizationId", description: "Organization ID" })
	@ApiResponse({ status: 200, type: TeamInvitationEntity, isArray: true })
	list(@Param("organizationId") organizationId: string) {
		return this.teamInvitationService.listInvitations(organizationId);
	}

	@Post()
	@RequirePermission("team.invitations.write")
	@ApiOperation({ summary: "Invite a user to join the organization" })
	@ApiParam({ name: "organizationId", description: "Organization ID" })
	@ApiResponse({ status: 201, type: TeamInvitationEntity })
	create(
		@Param("organizationId") organizationId: string,
		@CurrentUser("id") userId: string,
		@CurrentMembership() membership: Membership,
		@Body() dto: CreateTeamInvitationDto,
	) {
		return this.teamInvitationService.createInvitation(
			organizationId,
			userId,
			membership,
			dto,
		);
	}

	@Patch(":invitationId/revoke")
	@RequirePermission("team.invitations.write")
	@HttpCode(200)
	@ApiOperation({ summary: "Revoke a pending invitation" })
	@ApiParam({ name: "organizationId", description: "Organization ID" })
	@ApiParam({ name: "invitationId", description: "Invitation ID" })
	@ApiResponse({ status: 200, description: "Invitation revoked" })
	revoke(
		@Param("organizationId") organizationId: string,
		@Param("invitationId") invitationId: string,
	) {
		return this.teamInvitationService.revokeInvitation(
			organizationId,
			invitationId,
		);
	}
}
