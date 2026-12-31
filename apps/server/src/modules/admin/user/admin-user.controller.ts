import {
	Body,
	Controller,
	Get,
	Param,
	Patch,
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
import { ListAdminQueryDto } from "@/modules/admin/dto/list-admin-query.dto";
import { AdminJwtAuthGuard } from "@/modules/auth/gaurds/admin-jwt-auth.guard";
import { PlatformAdminGuard } from "@/modules/auth/gaurds/platform-admin.guard";
import { AdminUserService } from "./admin-user.service";
import { UpdatePlatformRoleDto } from "./dto/update-platform-role.dto";

@ApiTags("Admin")
@ApiBearerAuth()
@UseGuards(AdminJwtAuthGuard, PlatformAdminGuard)
@Controller("admin")
export class AdminUserController {
	constructor(private readonly adminUserService: AdminUserService) {}

	@Get("users")
	@ApiOperation({ summary: "List users across the platform" })
	@ApiResponse({ status: 200, description: "Users returned" })
	listUsers(@Query() query: ListAdminQueryDto) {
		return this.adminUserService.listUsers(query);
	}

	@Get("platform-staff")
	@ApiOperation({ summary: "List users with platform roles (staff)" })
	@ApiResponse({ status: 200, description: "Platform staff returned" })
	listPlatformStaff() {
		return this.adminUserService.listPlatformStaff();
	}

	@Patch("users/:userId/platform-role")
	@ApiOperation({
		summary: "Assign or update user platform role (SUPER_ADMIN only)",
	})
	@ApiParam({ name: "userId", description: "User ID" })
	@ApiResponse({ status: 200, description: "Platform role updated" })
	updateUserPlatformRole(
		@Param("userId") userId: string,
		@Body() dto: UpdatePlatformRoleDto,
		@CurrentUser("id") callerId: string,
	) {
		return this.adminUserService.updateUserPlatformRole(
			userId,
			dto.roleId,
			callerId,
		);
	}
}
