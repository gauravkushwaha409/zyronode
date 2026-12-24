import { Injectable } from "@nestjs/common";
import Stripe from "stripe";
import { StripePriceService } from "../../../infrastructure/stripe/stripe-price.service";
import { StripeProductService } from "../../../infrastructure/stripe/stripe-product.service";

@Injectable()
export class AdminStripeService {
	constructor(
		private stripeProductService: StripeProductService,
		private stripePriceService: StripePriceService,
	) {}

	async listStripeProducts() {
		const products = await this.stripeProductService.list({ limit: 100 });
		return {
			message: "Stripe products fetched successfully",
			data: products.data,
		};
	}

	async listStripePrices() {
		const prices = await this.stripePriceService.list({
			limit: 100,
			expand: ["data.product"],
		});
		return {
			message: "Stripe prices fetched successfully",
			data: prices.data,
		};
	}

	async getStripePrice(priceId: string) {
		const price = await this.stripePriceService.retrieve(priceId, {
			expand: ["product"],
		});
		return {
			message: "Stripe price fetched successfully",
			data: price,
		};
	}

	createStripeProduct(params: Stripe.ProductCreateParams) {
		return this.stripeProductService.create(params);
	}
	updateStripeProduct(id: string, params: Stripe.ProductUpdateParams) {
		return this.stripeProductService.update(id, params);
	}
	archiveStripeProduct(id: string) {
		return this.stripeProductService.archive(id);
	}
	createStripePrice(params: Stripe.PriceCreateParams) {
		return this.stripePriceService.create(params);
	}
	updateStripePrice(id: string, params: Stripe.PriceUpdateParams) {
		return this.stripePriceService.update(id, params);
	}
	archiveStripePrice(id: string) {
		return this.stripePriceService.archive(id);
	}
}
