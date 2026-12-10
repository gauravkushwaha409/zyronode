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
import { CurrentUser } from "../../common/decorator/current-user.decorator";
import { JwtAuthGuard } from "../../common/gaurds/jwt-auth.guard";
import { ActiveOrganizationId } from "../active-organization.decorator";
import { CancelSubscriptionDto } from "../dto/cancel-subscription.dto";
import { ListHistoryQueryDto } from "../dto/list-history-query.dto";
import { PlanTargetDto } from "../dto/plan-target.dto";
import { ScheduleDowngradeDto } from "../dto/schedule-downgrade.dto";
import { SubscriptionLifecycleService } from "../services/subscription-lifecycle.service";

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

	@Post("cycle/switch-to-annual/preview")
	@HttpCode(200)
	@ApiOperation({ summary: "Preview the prorated charge to switch to yearly" })
	previewSwitchToAnnual(
		@Body() dto: PlanTargetDto,
		@CurrentUser("id") userId: string,
		@ActiveOrganizationId() organizationId: string | undefined,
	) {
		return this.lifecycle.previewSwitchToAnnual(userId, organizationId, dto);
	}

	@Post("cycle/switch-to-annual")
	@HttpCode(200)
	@ApiOperation({ summary: "Switch to yearly billing now" })
	switchToAnnual(
		@Body() dto: PlanTargetDto,
		@CurrentUser("id") userId: string,
		@ActiveOrganizationId() organizationId: string | undefined,
	) {
		return this.lifecycle.switchToAnnual(userId, organizationId, dto);
	}

	@Post("cycle/schedule-switch-to-monthly/preview")
	@HttpCode(200)
	@ApiOperation({ summary: "Preview when a switch to monthly takes effect" })
	previewSwitchToMonthly(
		@Body() dto: PlanTargetDto,
		@CurrentUser("id") userId: string,
		@ActiveOrganizationId() organizationId: string | undefined,
	) {
		return this.lifecycle.previewSwitchToMonthly(userId, organizationId, dto);
	}

	@Post("cycle/schedule-switch-to-monthly")
	@HttpCode(200)
	@ApiOperation({ summary: "Switch to monthly billing at the period end" })
	scheduleSwitchToMonthly(
		@Body() dto: PlanTargetDto,
		@CurrentUser("id") userId: string,
		@ActiveOrganizationId() organizationId: string | undefined,
	) {
		return this.lifecycle.scheduleSwitchToMonthly(userId, organizationId, dto);
	}

	@Post("cycle/cancel-scheduled-switch")
	@HttpCode(200)
	@ApiOperation({ summary: "Cancel the scheduled switch to monthly billing" })
	cancelScheduledSwitch(
		@CurrentUser("id") userId: string,
		@ActiveOrganizationId() organizationId: string | undefined,
	) {
		return this.lifecycle.cancelScheduledSwitch(userId, organizationId);
	}

	@Get("upcoming-invoice")
	@ApiOperation({ summary: "The next invoice Stripe will send, or why none" })
	upcomingInvoice(
		@CurrentUser("id") userId: string,
		@ActiveOrganizationId() organizationId: string | undefined,
	) {
		return this.lifecycle.upcomingInvoice(userId, organizationId);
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
