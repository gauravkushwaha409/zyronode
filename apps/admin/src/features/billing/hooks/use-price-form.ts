import { useForm } from "@package/form";
import type { PriceFormSchema } from "../schema/price.schema";
import { priceSchema } from "../schema/price.schema";

export const DEFAULT_PRICE_FORM_VALUES: PriceFormSchema = {
	product: "",
	amount: 0,
	currency: "usd",
	interval: "month",
	nickname: "",
	active: true,
};

export function usePriceForm(defaultValues?: Partial<PriceFormSchema>) {
	const form = useForm<PriceFormSchema>({
		defaultValues: { ...DEFAULT_PRICE_FORM_VALUES, ...defaultValues },
		schema: priceSchema,
	});

	return { form };
}
