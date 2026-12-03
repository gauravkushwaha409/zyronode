import type { RawBodyRequest } from "@nestjs/common";
import {
	Body,
	Controller,
	Get,
	Headers,
	HttpCode,
	Param,
	Post,
	Req,
	UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Request } from "express";
import { CurrentUser } from "../common/decorator/current-user.decorator";
import { JwtAuthGuard } from "../common/gaurds/jwt-auth.guard";
import { CreateCheckoutSessionDto } from "../organization/dto/create-checkout-session.dto";
import { BillingService } from "./billing.service";
import { ChangePlanDto } from "./dto/change-plan.dto";

@ApiTags("Billing")
@Controller("billing")
export class BillingController {
	constructor(private readonly billing: BillingService) {}

	@Post("organizations/:organizationId/checkout-session")
	@UseGuards(JwtAuthGuard)
	@ApiBearerAuth()
	@ApiOperation({ summary: "Create a Stripe Checkout subscription session" })
	createCheckout(
		@Param("organizationId") organizationId: string,
		@Body() dto: CreateCheckoutSessionDto,
		@CurrentUser("id") userId: string,
	) {
		return this.billing.createCheckoutSession(
			organizationId,
			userId,
			dto.planId,
			dto.interval,
		);
	}

	@Post("subscriptions/upgrade/preview")
	@HttpCode(200)
	@UseGuards(JwtAuthGuard)
	@ApiBearerAuth()
	@ApiOperation({ summary: "Preview a plan upgrade's prorated charge" })
	previewUpgrade(
		@Body() dto: ChangePlanDto,
		@CurrentUser("id") userId: string,
		@Req() request: Request,
	) {
		return this.billing.previewUpgrade(
			userId,
			this.currentOrganizationId(request),
			dto.plan_id,
		);
	}

	@Post("subscriptions/upgrade")
	@HttpCode(200)
	@UseGuards(JwtAuthGuard)
	@ApiBearerAuth()
	@ApiOperation({ summary: "Upgrade the active subscription's plan" })
	upgrade(
		@Body() dto: ChangePlanDto,
		@CurrentUser("id") userId: string,
		@Req() request: Request,
	) {
		return this.billing.upgradeSubscription(
			userId,
			this.currentOrganizationId(request),
			dto.plan_id,
		);
	}

	@Post("subscriptions/pending-change/complete")
	@HttpCode(200)
	@UseGuards(JwtAuthGuard)
	@ApiBearerAuth()
	@ApiOperation({ summary: "Finish a plan change after the bank's check" })
	completePendingPlanChange(
		@CurrentUser("id") userId: string,
		@Req() request: Request,
	) {
		return this.billing.completePendingPlanChange(
			userId,
			this.currentOrganizationId(request),
		);
	}

	@Get("plans")
	@UseGuards(JwtAuthGuard)
	@ApiBearerAuth()
	@ApiOperation({ summary: "List every purchasable plan and billing interval" })
	listPlans() {
		return this.billing.listBillingPlans();
	}

	@Get("subscriptions/plans")
	@UseGuards(JwtAuthGuard)
	@ApiBearerAuth()
	@ApiOperation({ summary: "List plans for the active workspace" })
	listWorkspacePlans() {
		return this.billing.listWorkspaceBillingPlans();
	}

	@Get("subscriptions/current")
	@UseGuards(JwtAuthGuard)
	@ApiBearerAuth()
	@ApiOperation({ summary: "Get the active workspace's current subscription" })
	getCurrentSubscription(
		@CurrentUser("id") userId: string,
		@Req() request: Request,
	) {
		return this.billing.getCurrentSubscription(
			userId,
			this.currentOrganizationId(request),
		);
	}

	@Post("organizations/:organizationId/portal-session")
	@UseGuards(JwtAuthGuard)
	@ApiBearerAuth()
	createPortal(
		@Param("organizationId") organizationId: string,
		@CurrentUser("id") userId: string,
	) {
		return this.billing.createPortalSession(organizationId, userId);
	}

	@Post("stripe/webhook")
	handleWebhook(
		@Headers("stripe-signature") signature: string,
		@Req() request: RawBodyRequest<Request>,
	) {
		return this.billing.handleWebhook(request.rawBody, signature);
	}

	private currentOrganizationId(request: Request) {
		return request.cookies?.organization as string | undefined;
	}
}
