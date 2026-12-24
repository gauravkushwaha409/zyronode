import { Injectable } from "@nestjs/common";
import Stripe from "stripe";
import { StripeService } from "./stripe.service";

@Injectable()
export class StripeProductService {
	constructor(private readonly stripeService: StripeService) {}

	async list(params?: Stripe.ProductListParams) {
		return this.stripeService.getClient().products.list(params);
	}

	async create(params: Stripe.ProductCreateParams) {
		return this.stripeService.getClient().products.create(params);
	}

	async retrieve(productId: string, params?: Stripe.ProductRetrieveParams) {
		return this.stripeService.getClient().products.retrieve(productId, params);
	}

	async update(productId: string, params: Stripe.ProductUpdateParams) {
		return this.stripeService.getClient().products.update(productId, params);
	}

	async archive(productId: string) {
		return this.update(productId, { active: false });
	}
}
