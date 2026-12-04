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
