import { DialogWrapper } from "@package/ui";
import type { StripeCatalog } from "../types";
import {
	CreatePriceMutation,
	EditPriceMutation,
} from "./price-mutation";

export function CreatePriceDialog({
	products,
	onClose,
}: {
	products: StripeCatalog.Product[];
	onClose: () => void;
}) {
	return (
		<DialogWrapper
			open
			onOpenChange={(open) => !open && onClose()}
			title="Create price"
			description="Create a recurring Stripe price for an existing product."
		>
			<CreatePriceMutation products={products} onClose={onClose} />
		</DialogWrapper>
	);
}

export function EditPriceDialog({
	price,
	products,
	onClose,
}: {
	price: StripeCatalog.Price;
	products: StripeCatalog.Product[];
	onClose: () => void;
}) {
	return (
		<DialogWrapper
			open
			onOpenChange={(open) => !open && onClose()}
			title="Edit price"
			description={`Update details for price ${price.id}`}
		>
			<EditPriceMutation price={price} products={products} onClose={onClose} />
		</DialogWrapper>
	);
}
