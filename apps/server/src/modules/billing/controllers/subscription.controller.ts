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
import { ActiveOrganizationId } from "@/common/decorator/param/active-organization.decorator";
import { CurrentUser } from "@/common/decorator/param/current-user.decorator";
import { JwtAuthGuard } from "@/common/gaurds/jwt-auth.guard";
import { CancelSubscriptionDto } from "@/modules/billing/dto/cancel-subscription.dto";
import { ChangePlanDto } from "@/modules/billing/dto/change-plan.dto";
import { ListHistoryQueryDto } from "@/modules/billing/dto/list-history-query.dto";
import { PlanTargetDto } from "@/modules/billing/dto/plan-target.dto";
import { ScheduleDowngradeDto } from "@/modules/billing/dto/schedule-downgrade.dto";
import { BillingService } from "@/modules/billing/services/billing.service";
import { SubscriptionService } from "@/modules/billing/services/subscription.service";

@ApiTags("Billing")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("billing/subscriptions")
export class SubscriptionController {
	constructor(
		private readonly lifecycle: SubscriptionService,
		private readonly billing: BillingService,
	) {}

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

	@Get("current-subscription")
	@ApiOperation({ summary: "Get the active workspace's current subscription" })
	getCurrentSubscription(
		@CurrentUser("id") userId: string,
		@ActiveOrganizationId() organizationId: string | undefined,
	) {
		return this.billing.getCurrentSubscription(userId, organizationId);
	}

	@Post("upgrade/preview")
	@HttpCode(200)
	@ApiOperation({ summary: "Preview a plan upgrade's prorated charge" })
	previewUpgrade(
		@Body() dto: ChangePlanDto,
		@CurrentUser("id") userId: string,
		@ActiveOrganizationId() organizationId: string | undefined,
	) {
		return this.billing.previewUpgrade(userId, organizationId, dto.plan_id);
	}

	@Post("upgrade")
	@HttpCode(200)
	@ApiOperation({ summary: "Upgrade the active subscription's plan" })
	upgrade(
		@Body() dto: ChangePlanDto,
		@CurrentUser("id") userId: string,
		@ActiveOrganizationId() organizationId: string | undefined,
	) {
		return this.billing.upgradeSubscription(userId, organizationId, dto.plan_id);
	}

	@Post("pending-change/complete")
	@HttpCode(200)
	@ApiOperation({ summary: "Finish a plan change after the bank's check" })
	completePendingPlanChange(
		@CurrentUser("id") userId: string,
		@ActiveOrganizationId() organizationId: string | undefined,
	) {
		return this.billing.completePendingPlanChange(userId, organizationId);
	}
}
