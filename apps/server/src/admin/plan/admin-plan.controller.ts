import {
	Body,
	Controller,
	Get,
	Param,
	Patch,
	Post,
	UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { AdminJwtAuthGuard } from "../../auth/gaurds/admin-jwt-auth.guard";
import { PlatformAdminGuard } from "../../auth/gaurds/platform-admin.guard";
import { CurrentUser } from "../../common/decorator/current-user.decorator";
import { AdminPlanService } from "./admin-plan.service";
import { CreatePlanDto } from "./dto/create-plan.dto";
import { UpdatePlanDto } from "./dto/update-plan.dto";

@ApiTags("Admin")
@ApiBearerAuth()
@UseGuards(AdminJwtAuthGuard, PlatformAdminGuard)
@Controller("admin")
export class AdminPlanController {
	constructor(private readonly adminPlanService: AdminPlanService) {}

	@Get("all-plan")
	@ApiOperation({ summary: "List SaaS subscription plans" })
	listPlans() {
		return this.adminPlanService.listPlans();
	}

	@Post("plans")
	@ApiOperation({ summary: "Create a SaaS subscription plan" })
	createPlan(@Body() dto: CreatePlanDto, @CurrentUser("id") callerId: string) {
		return this.adminPlanService.createPlan(dto, callerId);
	}

	@Patch("plans/:planId")
	@ApiOperation({ summary: "Update a SaaS subscription plan" })
	updatePlan(
		@Param("planId") planId: string,
		@Body() dto: UpdatePlanDto,
		@CurrentUser("id") callerId: string,
	) {
		return this.adminPlanService.updatePlan(planId, dto, callerId);
	}
}
