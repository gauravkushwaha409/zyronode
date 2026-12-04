import {
	Body,
	Controller,
	Get,
	HttpCode,
	Post,
	Query,
	UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser } from "../common/decorator/current-user.decorator";
import { JwtAuthGuard } from "../common/gaurds/jwt-auth.guard";
import { ActiveOrganizationId } from "./active-organization.decorator";
import { CancelSubscriptionDto } from "./dto/cancel-subscription.dto";
import { ListHistoryQueryDto } from "./dto/list-history-query.dto";
import { PlanTargetDto } from "./dto/plan-target.dto";
import { ScheduleDowngradeDto } from "./dto/schedule-downgrade.dto";
import { SubscriptionLifecycleService } from "./subscription-lifecycle.service";

@ApiTags("Billing")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("billing/subscriptions")
export class SubscriptionLifecycleController {
	constructor(private readonly lifecycle: SubscriptionLifecycleService) {}

	@Post("cancel")
	@HttpCode(200)
	@ApiOperation({ summary: "Cancel the subscription at period end" })
	cancel(
		@Body() dto: CancelSubscriptionDto,
		@CurrentUser("id") userId: string,
		@ActiveOrganizationId() organizationId: string | undefined,
	) {
		return this.lifecycle.cancel(userId, organizationId, dto);
	}

	@Post("resume")
	@HttpCode(200)
	@ApiOperation({ summary: "Resume a subscription scheduled to cancel" })
	resume(
		@CurrentUser("id") userId: string,
		@ActiveOrganizationId() organizationId: string | undefined,
	) {
		return this.lifecycle.resume(userId, organizationId);
	}

	@Post("downgrade/preview")
	@HttpCode(200)
	@ApiOperation({ summary: "Preview a downgrade at the end of the period" })
	previewDowngrade(
		@Body() dto: PlanTargetDto,
		@CurrentUser("id") userId: string,
		@ActiveOrganizationId() organizationId: string | undefined,
	) {
		return this.lifecycle.previewDowngrade(userId, organizationId, dto);
	}

	@Post("downgrade")
	@HttpCode(200)
	@ApiOperation({ summary: "Schedule a downgrade for the end of the period" })
	scheduleDowngrade(
		@Body() dto: ScheduleDowngradeDto,
		@CurrentUser("id") userId: string,
		@ActiveOrganizationId() organizationId: string | undefined,
	) {
		return this.lifecycle.scheduleDowngrade(userId, organizationId, dto);
	}

	@Post("downgrade/cancel")
	@HttpCode(200)
	@ApiOperation({ summary: "Cancel the scheduled downgrade" })
	cancelScheduledDowngrade(
		@CurrentUser("id") userId: string,
		@ActiveOrganizationId() organizationId: string | undefined,
	) {
		return this.lifecycle.cancelScheduledDowngrade(userId, organizationId);
	}

	@Get("history")
	@ApiOperation({ summary: "List subscription history events" })
	history(
		@Query() query: ListHistoryQueryDto,
		@CurrentUser("id") userId: string,
		@ActiveOrganizationId() organizationId: string | undefined,
	) {
		return this.lifecycle.history(userId, organizationId, query);
	}
}
