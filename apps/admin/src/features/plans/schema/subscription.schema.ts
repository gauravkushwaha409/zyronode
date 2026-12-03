import { z } from "zod";

const nullableNumber = () =>
	z.preprocess(
		(val) => (val === "" || val == null ? undefined : Number(val)),
		z.number().min(0).optional(),
	);

export const subscriptionSchema = z.object({
	name: z.string().min(1, "Subscription name is required"),
	slug: z.string().min(1, "Slug is required"),
	description: z.string().optional(),
	monthlyPrice: nullableNumber(),
	annualPrice: nullableNumber(),
	stripeProductId: z.string().optional(),
	stripeMonthlyPriceId: z.string().optional(),
	stripeAnnualPriceId: z.string().optional(),
	maxMembers: nullableNumber(),
	maxVisitors: nullableNumber(),
	isActive: z.boolean(),
});

export type SubscriptionFormSchema = z.infer<typeof subscriptionSchema>;
