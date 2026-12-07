import { Module } from "@nestjs/common";
import { StripeService } from "./stripe.service";
import { StripePriceService } from "./stripe-price.service";
import { StripeProductService } from "./stripe-product.service";

@Module({
	providers: [StripeService, StripeProductService, StripePriceService],
	exports: [StripeService, StripeProductService, StripePriceService],
})
export class StripeModule { }
