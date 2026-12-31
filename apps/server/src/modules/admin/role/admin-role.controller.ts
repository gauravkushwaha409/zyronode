import {
	Body,
	Controller,
	Delete,
	Get,
	HttpCode,
	Param,
	Patch,
	Post,
	Query,
	UseGuards,
} from "@nestjs/common";
import {
	ApiBearerAuth,
	ApiOperation,
	ApiParam,
	ApiResponse,
	ApiTags,
} from "@nestjs/swagger";
import { CurrentUser } from "@/common/decorator/param/current-user.decorator";
import { AdminJwtAuthGuard } from "@/modules/auth/gaurds/admin-jwt-auth.guard";
import { PlatformAdminGuard } from "@/modules/auth/gaurds/platform-admin.guard";
import { CreateRoleDto } from "@/modules/organization/role/dto/create-role.dto";
import { UpdateRoleDto } from "@/modules/organization/role/dto/update-role.dto";
import { AdminRoleService } from "./admin-role.service";
import { ListRolesQueryDto } from "./dto/list-roles-query.dto";

@ApiTags("Admin")
@ApiBearerAuth()
@UseGuards(AdminJwtAuthGuard, PlatformAdminGuard)
@Controller("admin")
export class AdminRoleController {
	constructor(private readonly adminRoleService: AdminRoleService) {}

	@Get("roles")
	@ApiOperation({ summary: "List system and custom roles across the platform" })
	@ApiResponse({ status: 200, description: "Roles returned" })
	listRoles(@Query() query: ListRolesQueryDto) {
		return this.adminRoleService.listRoles(query);
	}

	@Get("permissions")
	@ApiOperation({ summary: "List global system permissions" })
	@ApiResponse({ status: 200, description: "Permissions returned" })
	listPermissions() {
		return this.adminRoleService.listPermissions();
	}

	@Post("roles")
	@ApiOperation({ summary: "Create a role from admin" })
	@ApiResponse({ status: 201, description: "Role created" })
	createRole(@Body() dto: CreateRoleDto, @CurrentUser("id") callerId: string) {
		return this.adminRoleService.createRole(dto, callerId);
	}

	@Patch("roles/:roleId")
	@ApiOperation({ summary: "Update role details and permissions" })
	@ApiParam({ name: "roleId", description: "Role ID" })
	@ApiResponse({ status: 200, description: "Role updated" })
	updateRole(
		@Param("roleId") roleId: string,
		@Body() dto: UpdateRoleDto,
		@CurrentUser("id") callerId: string,
	) {
		return this.adminRoleService.updateRole(roleId, dto, callerId);
	}

	@Delete("roles/:roleId")
	@HttpCode(200)
	@ApiOperation({ summary: "Delete an unassigned custom role" })
	@ApiParam({ name: "roleId", description: "Role ID" })
	@ApiResponse({ status: 200, description: "Role deleted" })
	deleteRole(
		@Param("roleId") roleId: string,
		@CurrentUser("id") callerId: string,
	) {
		return this.adminRoleService.deleteRole(roleId, callerId);
	}
}
