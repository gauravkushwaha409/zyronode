import type { RawBodyRequest } from "@nestjs/common";
import {
	Body,
	Controller,
	Headers,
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
}
