import {
	Body,
	Controller,
	Delete,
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
import { JwtAuthGuard } from "@/common/gaurds/jwt-auth.guard";
import { OrganizationMemberGuard } from "@/common/gaurds/organization-member.guard";
import { AddTeamMembersDto } from "./dto/add-team-members.dto";
import { CreateTeamDto } from "./dto/create-team.dto";
import { UpdateTeamDto } from "./dto/update-team.dto";
import { TeamEntity } from "./entities/team.entity";
import { TeamService } from "./team.service";

@ApiTags("Teams")
@Controller("organizations/:organizationId/teams")
@UseGuards(JwtAuthGuard, OrganizationMemberGuard)
@OrganizationIdFrom("param")
@ApiBearerAuth()
export class TeamController {
	constructor(private readonly teamService: TeamService) {}

	@Get()
	@RequirePermission("team.teams.read")
	@ApiOperation({ summary: "List organization teams" })
	@ApiParam({ name: "organizationId", description: "Organization ID" })
	@ApiResponse({ status: 200, type: TeamEntity, isArray: true })
	list(@Param("organizationId") organizationId: string) {
		return this.teamService.listTeams(organizationId);
	}

	@Post()
	@RequirePermission("team.teams.write")
	@ApiOperation({ summary: "Create a team" })
	@ApiParam({ name: "organizationId", description: "Organization ID" })
	@ApiResponse({ status: 201, type: TeamEntity })
	create(
		@Param("organizationId") organizationId: string,
		@Body() dto: CreateTeamDto,
	) {
		return this.teamService.createTeam(organizationId, dto);
	}

	@Patch(":teamId")
	@RequirePermission("team.teams.write")
	@ApiOperation({ summary: "Update a team (name, description, leader)" })
	@ApiParam({ name: "organizationId", description: "Organization ID" })
	@ApiParam({ name: "teamId", description: "Team ID" })
	@ApiResponse({ status: 200, type: TeamEntity })
	update(
		@Param("organizationId") organizationId: string,
		@Param("teamId") teamId: string,
		@Body() dto: UpdateTeamDto,
	) {
		return this.teamService.updateTeam(organizationId, teamId, dto);
	}

	@Delete(":teamId")
	@RequirePermission("team.teams.write")
	@HttpCode(200)
	@ApiOperation({ summary: "Delete a team" })
	@ApiParam({ name: "organizationId", description: "Organization ID" })
	@ApiParam({ name: "teamId", description: "Team ID" })
	@ApiResponse({ status: 200, description: "Team deleted" })
	remove(
		@Param("organizationId") organizationId: string,
		@Param("teamId") teamId: string,
	) {
		return this.teamService.deleteTeam(organizationId, teamId);
	}

	@Post(":teamId/members")
	@RequirePermission("team.teams.write")
	@ApiOperation({ summary: "Add organization members to a team" })
	@ApiParam({ name: "organizationId", description: "Organization ID" })
	@ApiParam({ name: "teamId", description: "Team ID" })
	@ApiResponse({ status: 200, type: TeamEntity })
	addMembers(
		@Param("organizationId") organizationId: string,
		@Param("teamId") teamId: string,
		@Body() dto: AddTeamMembersDto,
	) {
		return this.teamService.addMembers(organizationId, teamId, dto.memberIds);
	}

	@Delete(":teamId/members/:memberId")
	@RequirePermission("team.teams.write")
	@HttpCode(200)
	@ApiOperation({ summary: "Remove a member from a team" })
	@ApiParam({ name: "organizationId", description: "Organization ID" })
	@ApiParam({ name: "teamId", description: "Team ID" })
	@ApiParam({ name: "memberId", description: "Member user ID" })
	@ApiResponse({ status: 200, type: TeamEntity })
	removeMember(
		@Param("organizationId") organizationId: string,
		@Param("teamId") teamId: string,
		@Param("memberId") memberId: string,
	) {
		return this.teamService.removeMember(organizationId, teamId, memberId);
	}
}
