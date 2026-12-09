import { FormWrapper } from "@package/form";
import { toast } from "@package/ui";
import { useCreatePriceMutation, useUpdatePriceMutation } from "../hooks";
import {
	usePriceCreateDialog,
	usePriceEditDialog,
} from "../hooks/use-price-dialog";
import { usePriceForm } from "../hooks/use-price-form";
import type { PriceService } from "../services/stripe-catalog.service";
import type { Price } from "../types/price";
import type { Product } from "../types/product";
import { PriceForm } from "./price-form";

export function CreatePriceMutation({ products }: { products: Product[] }) {
	const { form } = usePriceForm();
	const mutation = useCreatePriceMutation();
	const { close } = usePriceCreateDialog();

	const handleSubmit = form.handleSubmit((data) => {
		if (!data.product || !data.amount || data.amount <= 0) {
			toast.error(
				"Select a product and enter a valid amount in minor currency units",
			);
			return;
		}
		mutation.mutate(
			{
				product: data.product,
				unit_amount: data.amount,
				currency: (data.currency ?? "usd").toLowerCase(),
				recurring: { interval: data.interval as "month" | "year" },
			} as PriceService.CreatePayload,
			{
				onSuccess: () => {
					toast.success("Price created successfully");
					close();
				},
				onError: (err) => {
					toast.error(err.response?.data?.error || "Failed to create price");
				},
			},
		);
	});

	return (
		<FormWrapper useFormMethods={form} formProps={{ onSubmit: handleSubmit }}>
			<PriceForm products={products} isDisabled={false} />
		</FormWrapper>
	);
}

export function EditPriceMutation({
	price,
	products,
}: {
	price: Price;
	products: Product[];
}) {
	const { form } = usePriceForm({
		product:
			typeof price.product === "string" ? price.product : (price.product.id ?? ""),
		amount: price.unit_amount ?? 0,
		currency: price.currency,
		interval: price.recurring?.interval ?? "month",
		nickname: price.nickname ?? "",
		active: price.active,
	});
	const mutation = useUpdatePriceMutation();
	const { close } = usePriceEditDialog();

	const handleSubmit = form.handleSubmit((data) => {
		mutation.mutate(
			{
				id: price.id,
				payload: {
					nickname: data.nickname || undefined,
					active: data.active,
				},
			},
			{
				onSuccess: () => {
					toast.success("Price updated successfully");
					close();
				},
				onError: (err) => {
					toast.error(err.response?.data?.error || "Failed to update price");
				},
			},
		);
	});

	return (
		<FormWrapper useFormMethods={form} formProps={{ onSubmit: handleSubmit }}>
			<PriceForm products={products} isDisabled={true} />
		</FormWrapper>
	);
}
