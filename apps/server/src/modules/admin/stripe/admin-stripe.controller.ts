import {
	Body,
	Controller,
	Delete,
	Get,
	Param,
	Patch,
	Post,
	UseGuards,
} from "@nestjs/common";
import {
	ApiBearerAuth,
	ApiOperation,
	ApiResponse,
	ApiTags,
} from "@nestjs/swagger";
import Stripe from "stripe";
import { AdminJwtAuthGuard } from "@/modules/auth/gaurds/admin-jwt-auth.guard";
import { PlatformAdminGuard } from "@/modules/auth/gaurds/platform-admin.guard";
import { AdminStripeService } from "./admin-stripe.service";

@ApiTags("Admin")
@ApiBearerAuth()
@UseGuards(AdminJwtAuthGuard, PlatformAdminGuard)
@Controller("admin/stripe")
export class AdminStripeController {
	constructor(private readonly adminStripeService: AdminStripeService) {}

	@Get("products")
	@ApiOperation({ summary: "List Stripe products" })
	@ApiResponse({ status: 200, description: "Stripe products returned" })
	listStripeProducts() {
		return this.adminStripeService.listStripeProducts();
	}

	@Get("prices")
	@ApiOperation({ summary: "List Stripe prices" })
	@ApiResponse({ status: 200, description: "Stripe prices returned" })
	listStripePrices() {
		return this.adminStripeService.listStripePrices();
	}

	@Get("prices/:priceId")
	@ApiOperation({ summary: "Get a Stripe price" })
	@ApiResponse({ status: 200, description: "Stripe price returned" })
	getStripePrice(@Param("priceId") priceId: string) {
		return this.adminStripeService.getStripePrice(priceId);
	}

	@Post("products")
	createStripeProduct(@Body() params: Stripe.ProductCreateParams) {
		return this.adminStripeService.createStripeProduct(params);
	}

	@Patch("products/:productId")
	updateStripeProduct(
		@Param("productId") id: string,
		@Body() params: Stripe.ProductUpdateParams,
	) {
		return this.adminStripeService.updateStripeProduct(id, params);
	}

	@Delete("products/:productId")
	archiveStripeProduct(@Param("productId") id: string) {
		return this.adminStripeService.archiveStripeProduct(id);
	}

	@Post("prices")
	createStripePrice(@Body() params: Stripe.PriceCreateParams) {
		return this.adminStripeService.createStripePrice(params);
	}

	@Patch("prices/:priceId")
	updateStripePrice(
		@Param("priceId") id: string,
		@Body() params: Stripe.PriceUpdateParams,
	) {
		return this.adminStripeService.updateStripePrice(id, params);
	}

	@Delete("prices/:priceId")
	archiveStripePrice(@Param("priceId") id: string) {
		return this.adminStripeService.archiveStripePrice(id);
	}
}
