import { useQueryParams } from "@package/hooks";

export const useProductCreateDialog = () => {
	const { set, remove, value } = useQueryParams();

	const isOpen = !!value["create-product"];

	const open = () => {
		set({ "create-product": "active", "edit-product": undefined });
	};

	const close = () => {
		remove(["create-product"]);
	};

	return {
		isOpen,
		open,
		close,
	};
};

export const useProductEditDialog = () => {
	const { set, remove, value } = useQueryParams();

	const isOpen = !!value["edit-product"];
	const id = value["edit-product"] ?? undefined;

	const open = (id: string) => {
		set({ "edit-product": id, "create-product": undefined });
	};

	const close = () => {
		remove(["edit-product"]);
	};

	return {
		isOpen,
		id,
		open,
		close,
	};
};
