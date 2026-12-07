import { registerAs } from "@nestjs/config";

export const stripeConfig = registerAs("stripe", () => ({
	secretKey: process.env.STRIPE_SECRET_KEY || undefined,
	webhookSecret: process.env.STRIPE_WEBHOOK_SECRET || undefined,
}));
