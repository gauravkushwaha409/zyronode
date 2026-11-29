import { Injectable, InternalServerErrorException } from "@nestjs/common";
import Stripe from "stripe";

@Injectable()
export class StripeService {
	private readonly client = process.env.STRIPE_SECRET_KEY
		? new Stripe(process.env.STRIPE_SECRET_KEY)
		: null;

	getClient() {
		if (!this.client)
			throw new InternalServerErrorException("Stripe is not configured");
		return this.client;
	}
}
