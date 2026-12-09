import { FormWrapper, useForm } from "@package/form";
import { toast } from "@package/ui";
import {
	useCreateProductMutation,
	useUpdateProductMutation,
} from "../hooks";
import { useProductCreateDialog } from "../hooks/use-product-dialog";
import { useProductEditDialog } from "../hooks/use-product-dialog";
import type { Product } from "../types/product";
import { ProductForm } from "./product-form";

export function CreateProductMutation() {
	const form = useForm({
		defaultValues: { name: "", description: "" },
	});
	const mutation = useCreateProductMutation();
	const { close } = useProductCreateDialog();

	const handleSubmit = form.handleSubmit((data) => {
		mutation.mutate(
			{
				name: data.name.trim(),
				description: data.description.trim() || undefined,
			},
			{
				onSuccess: () => {
					toast.success("Product created successfully");
					close();
				},
				onError: () => toast.error("Unable to create product"),
			}
		);
	});

	return (
		<FormWrapper
			useFormMethods={form}
			formProps={{ onSubmit: handleSubmit }}
		>
			<ProductForm isPending={mutation.isPending} />
		</FormWrapper>
	);
}

export function EditProductMutation({
	product,
}: {
	product: Product;
}) {
	const form = useForm({
		defaultValues: {
			name: product.name,
			description: product.description ?? "",
		},
	});
	const mutation = useUpdateProductMutation();
	const { close } = useProductEditDialog();

	const handleSubmit = form.handleSubmit((data) => {
		mutation.mutate(
			{
				id: product.id,
				payload: {
					name: data.name.trim(),
					description: data.description.trim() || undefined,
				},
			},
			{
				onSuccess: () => {
					toast.success("Product updated successfully");
					close();
				},
				onError: () => toast.error("Unable to update product"),
			}
		);
	});

	return (
		<FormWrapper
			useFormMethods={form}
			formProps={{ onSubmit: handleSubmit }}
		>
			<ProductForm isPending={mutation.isPending} />
		</FormWrapper>
	);
}
