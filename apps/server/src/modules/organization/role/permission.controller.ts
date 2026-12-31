import { Controller, Get, UseGuards } from "@nestjs/common";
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
import { PermissionEntity } from "./entities/permission.entity";
import { RoleService } from "./role.service";

@ApiTags("Permissions")
@Controller("organizations/:organizationId/permissions")
@UseGuards(JwtAuthGuard, OrganizationMemberGuard)
@OrganizationIdFrom("param")
@ApiBearerAuth()
export class PermissionController {
	constructor(private readonly roleService: RoleService) {}

	@Get()
	@RequirePermission("team.roles.read")
	@ApiOperation({ summary: "List the global permission registry" })
	@ApiParam({ name: "organizationId", description: "Organization ID" })
	@ApiResponse({ status: 200, type: PermissionEntity, isArray: true })
	list() {
		return this.roleService.listPermissions();
	}
}
