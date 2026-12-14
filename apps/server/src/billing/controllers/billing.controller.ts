import type { RawBodyRequest } from "@nestjs/common";
import {
	BadRequestException,
	Body,
	Controller,
	Get,
	Headers,
	Param,
	Post,
	Req,
	UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Request } from "express";
import { ActiveOrganizationId } from "../../common/decorator/active-organization.decorator";
import { CurrentUser } from "../../common/decorator/current-user.decorator";
import { JwtAuthGuard } from "../../common/gaurds/jwt-auth.guard";
import { CreateCheckoutSessionDto } from "../../organization/dto/create-checkout-session.dto";
import { BillingService } from "../services/billing.service";
import { BillingSyncService } from "../services/billing-sync.service";

@ApiTags("Billing")
@Controller("billing")
export class BillingController {
	constructor(
		private readonly billing: BillingService,
		private readonly sync: BillingSyncService,
	) {}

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

	@Post("checkout-sessions")
	@UseGuards(JwtAuthGuard)
	@ApiBearerAuth()
	@ApiOperation({ summary: "Create a Stripe Checkout subscription session" })
	async createCheckoutSession(
		@Body("plan_id") planId: string,
		@Body("interval") interval: "month" | "year" = "month",
		@CurrentUser("id") userId: string,
		@ActiveOrganizationId() organizationId: string,
	) {
		if (!organizationId) {
			throw new BadRequestException({
				message: "No active organization selected",
				error_code: "organization_not_selected",
			});
		}
		const result = await this.billing.createCheckoutSession(
			organizationId,
			userId,
			planId,
			interval,
		);
		const url = result.data.url;
		if (!url) throw new Error("Failed to create checkout session");
		return { checkout_session_id: url, checkout_url: url };
	}

	@Post("checkout/preview")
	@UseGuards(JwtAuthGuard)
	@ApiBearerAuth()
	@ApiOperation({ summary: "Preview a Stripe Checkout session" })
	async previewCheckout(
		@Body("plan_id") planId: string,
		@Body("interval") interval: "month" | "year" = "month",
		@CurrentUser("id") userId: string,
		@ActiveOrganizationId() organizationId: string,
	) {
		if (!organizationId) {
			throw new BadRequestException({
				message: "No active organization selected",
				error_code: "organization_not_selected",
			});
		}
		return this.billing.previewCheckout(organizationId, userId, planId, interval);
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
		console.log("Received Stripe webhook:", request.body);
		return this.sync.handleWebhook(request.rawBody, signature);
	}
}
