import { useQueryParams } from "@package/hooks";

export const useSubscriptionCreateDialog = () => {
	const { set, remove, value } = useQueryParams();

	const isOpen = !!value["create-subscription"];

	const open = () => {
		set({ "create-subscription": "active", "edit-subscription": undefined });
	};

	const close = () => {
		remove(["create-subscription"]);
	};

	return {
		isOpen,
		open,
		close,
	};
};

export const useSubscriptionEditDialog = () => {
	const { set, remove, value } = useQueryParams();

	const isOpen = !!value["edit-subscription"];
	const id = value["edit-subscription"] ?? undefined;

	const open = (id: string) => {
		set({ "edit-subscription": id, "create-subscription": undefined });
	};

	const close = () => {
		remove(["edit-subscription"]);
	};

	return {
		isOpen,
		id,
		open,
		close,
	};
};
