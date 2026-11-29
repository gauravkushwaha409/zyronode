import { Injectable } from "@nestjs/common";
import Stripe from "stripe";
import { StripeService } from "./stripe.service";

@Injectable()
export class StripePriceService {
	constructor(private readonly stripeService: StripeService) { }

	async list(params?: Stripe.PriceListParams) {
		return this.stripeService.getClient().prices.list(params);
	}

	async create(params: Stripe.PriceCreateParams) {
		return this.stripeService.getClient().prices.create(params);
	}

	async retrieve(priceId: string, params?: Stripe.PriceRetrieveParams) {
		return this.stripeService.getClient().prices.retrieve(priceId, params);
	}

	async update(priceId: string, params: Stripe.PriceUpdateParams) {
		return this.stripeService.getClient().prices.update(priceId, params);
	}

	async archive(priceId: string) {
		return this.update(priceId, { active: false });
	}
}
