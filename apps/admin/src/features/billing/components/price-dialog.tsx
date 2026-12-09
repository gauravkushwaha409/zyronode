import { DialogWrapper } from "@package/ui";
import {
	usePriceCreateDialog,
	usePriceEditDialog,
} from "../hooks/use-price-dialog";
import type { Price } from "../types/price";
import type { Product } from "../types/product";
import { CreatePriceMutation, EditPriceMutation } from "./price-mutation";

export function CreatePriceDialog({ products }: { products: Product[] }) {
	const { close } = usePriceCreateDialog();
	return (
		<DialogWrapper
			open
			onOpenChange={(open) => !open && close()}
			title="Create price"
			description="Create a recurring Stripe price for an existing product."
		>
			<CreatePriceMutation products={products} />
		</DialogWrapper>
	);
}

export function EditPriceDialog({
	price,
	products,
}: {
	price: Price;
	products: Product[];
}) {
	const { close } = usePriceEditDialog();
	return (
		<DialogWrapper
			open
			onOpenChange={(open) => !open && close()}
			title="Edit price"
			description={`Update details for price ${price.id}`}
		>
			<EditPriceMutation price={price} products={products} />
		</DialogWrapper>
	);
}
