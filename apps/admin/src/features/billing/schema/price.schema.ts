import { z } from "zod";

export const priceSchema = z.object({
	product: z.string().min(1, "Product is required"),
	amount: z.preprocess(
		(val) => (val === "" || val == null ? undefined : Number(val)),
		z
			.number()
			.int("Amount must be a whole number")
			.positive("Amount must be greater than 0"),
	),
	currency: z.string().min(1, "Currency is required"),
	interval: z.string().min(1, "Interval is required"),
	nickname: z.string().optional(),
	active: z.boolean(),
});

export type PriceFormSchema = z.infer<typeof priceSchema>;
