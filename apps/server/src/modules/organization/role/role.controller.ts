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
import { CurrentMembership } from "@/common/decorator/param/current-membership.decorator";
import { JwtAuthGuard } from "@/common/gaurds/jwt-auth.guard";
import { OrganizationMemberGuard } from "@/common/gaurds/organization-member.guard";
import type { Membership } from "@/common/organization-access/organization-access.service";
import { CreateRoleDto } from "./dto/create-role.dto";
import { UpdateRoleDto } from "./dto/update-role.dto";
import { RoleEntity } from "./entities/role.entity";
import { RoleService } from "./role.service";

@ApiTags("Roles")
@Controller("organizations/:organizationId/roles")
@UseGuards(JwtAuthGuard, OrganizationMemberGuard)
@OrganizationIdFrom("param")
@ApiBearerAuth()
export class RoleController {
	constructor(private readonly roleService: RoleService) {}

	// Open to every member: the app reads the caller's own permissions here.
	@Get()
	@ApiOperation({ summary: "List system and organization custom roles" })
	@ApiParam({ name: "organizationId", description: "Organization ID" })
	@ApiResponse({ status: 200, type: RoleEntity, isArray: true })
	list(@Param("organizationId") organizationId: string) {
		return this.roleService.listRoles(organizationId);
	}

	@Post()
	@RequirePermission("team.roles.write")
	@ApiOperation({ summary: "Create a custom role" })
	@ApiParam({ name: "organizationId", description: "Organization ID" })
	@ApiResponse({ status: 201, type: RoleEntity })
	create(
		@Param("organizationId") organizationId: string,
		@CurrentMembership() membership: Membership,
		@Body() dto: CreateRoleDto,
	) {
		return this.roleService.createRole(organizationId, membership, dto);
	}

	@Patch(":roleId")
	@RequirePermission("team.roles.write")
	@ApiOperation({
		summary: "Update a custom role (name, description, permissions)",
	})
	@ApiParam({ name: "organizationId", description: "Organization ID" })
	@ApiParam({ name: "roleId", description: "Role ID" })
	@ApiResponse({ status: 200, type: RoleEntity })
	update(
		@Param("organizationId") organizationId: string,
		@Param("roleId") roleId: string,
		@CurrentMembership() membership: Membership,
		@Body() dto: UpdateRoleDto,
	) {
		return this.roleService.updateRole(organizationId, membership, roleId, dto);
	}

	@Delete(":roleId")
	@RequirePermission("team.roles.write")
	@HttpCode(200)
	@ApiOperation({ summary: "Delete an unassigned custom role" })
	@ApiParam({ name: "organizationId", description: "Organization ID" })
	@ApiParam({ name: "roleId", description: "Role ID" })
	@ApiResponse({ status: 200, description: "Role deleted" })
	remove(
		@Param("organizationId") organizationId: string,
		@Param("roleId") roleId: string,
	) {
		return this.roleService.deleteRole(organizationId, roleId);
	}
}
