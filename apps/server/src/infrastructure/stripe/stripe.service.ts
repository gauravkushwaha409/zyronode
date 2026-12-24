import {
	Inject,
	Injectable,
	InternalServerErrorException,
} from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import Stripe from "stripe";
import { stripeConfig } from "../../config/stripe.config";

@Injectable()
export class StripeService {
	private readonly client: Stripe | null;

	constructor(
		@Inject(stripeConfig.KEY)
		private readonly config: ConfigType<typeof stripeConfig>,
	) {
		this.client = config.secretKey ? new Stripe(config.secretKey) : null;
	}

	isConfigured(): boolean {
		return this.client !== null;
	}

	getClient(): Stripe {
		if (!this.client)
			throw new InternalServerErrorException("Stripe is not configured");
		return this.client;
	}

	webhookSecret(): string | undefined {
		return this.config.webhookSecret;
	}
}
