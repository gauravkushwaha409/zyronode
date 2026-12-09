import { DialogWrapper } from "@package/ui";
import {
	useProductCreateDialog,
	useProductEditDialog,
} from "../hooks/use-product-dialog";
import type { Product } from "../types/product";
import { CreateProductMutation, EditProductMutation } from "./product-mutation";

export function CreateProductDialog() {
	const { close } = useProductCreateDialog();
	return (
		<DialogWrapper
			open
			onOpenChange={(open) => !open && close()}
			title="Create product"
			description="Create a product in your Stripe catalog."
		>
			<CreateProductMutation />
		</DialogWrapper>
	);
}

export function EditProductDialog({ product }: { product: Product }) {
	const { close } = useProductEditDialog();
	return (
		<DialogWrapper
			open
			onOpenChange={(open) => !open && close()}
			title="Edit product"
			description="Update this Stripe product."
		>
			<EditProductMutation product={product} />
		</DialogWrapper>
	);
}
