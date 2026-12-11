import {
	BadRequestException,
	Body,
	Controller,
	Post,
	UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ActiveOrganizationId } from "../../common/decorator/active-organization.decorator";
import { CurrentUser } from "../../common/decorator/current-user.decorator";
import { JwtAuthGuard } from "../../common/gaurds/jwt-auth.guard";
import { BillingService } from "../services/billing.service";

@ApiTags("Payment Integration")
@Controller("payment-integration")
export class PaymentIntegrationController {
	constructor(private readonly billing: BillingService) {}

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
}
