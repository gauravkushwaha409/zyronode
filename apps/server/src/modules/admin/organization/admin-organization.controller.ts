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
import { AdminOrganizationService } from "./admin-organization.service";
import { UpdateOrganizationPlanDto } from "./dto/update-organization-plan.dto";

@ApiTags("Admin")
@ApiBearerAuth()
@UseGuards(AdminJwtAuthGuard, PlatformAdminGuard)
@Controller("admin/organizations")
export class AdminOrganizationController {
	constructor(
		private readonly adminOrganizationService: AdminOrganizationService,
	) {}

	@Get()
	@ApiOperation({ summary: "List organizations across the platform" })
	@ApiResponse({ status: 200, description: "Organizations returned" })
	listOrganizations(@Query() query: ListAdminQueryDto) {
		return this.adminOrganizationService.listOrganizations(query);
	}

	@Patch(":organizationId/plan")
	@ApiOperation({ summary: "Change an organization's subscription plan" })
	@ApiParam({ name: "organizationId", description: "Organization ID" })
	updateOrganizationPlan(
		@Param("organizationId") organizationId: string,
		@Body() dto: UpdateOrganizationPlanDto,
		@CurrentUser("id") callerId: string,
	) {
		return this.adminOrganizationService.updateOrganizationPlan(
			organizationId,
			dto.planId ?? null,
			callerId,
		);
	}

	@Get(":organizationId/subscription")
	@ApiOperation({ summary: "Get an organization's current subscription" })
	@ApiParam({ name: "organizationId", description: "Organization ID" })
	getOrganizationSubscription(
		@Param("organizationId") organizationId: string,
		@CurrentUser("id") callerId: string,
	) {
		return this.adminOrganizationService.getOrganizationSubscription(
			organizationId,
			callerId,
		);
	}
}
