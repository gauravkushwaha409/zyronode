import { useQueryParams } from "@package/hooks";

export const usePriceCreateDialog = () => {
	const { set, remove, value } = useQueryParams();

	const isOpen = !!value["create-price"];

	const open = () => {
		set({ "create-price": "active", "edit-price": undefined });
	};

	const close = () => {
		remove(["create-price"]);
	};

	return {
		isOpen,
		open,
		close,
	};
};

export const usePriceEditDialog = () => {
	const { set, remove, value } = useQueryParams();

	const isOpen = !!value["edit-price"];
	const id = value["edit-price"] ?? undefined;

	const open = (id: string) => {
		set({ "edit-price": id, "create-price": undefined });
	};

	const close = () => {
		remove(["edit-price"]);
	};

	return {
		isOpen,
		id,
		open,
		close,
	};
};
