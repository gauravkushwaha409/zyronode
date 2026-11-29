import { create } from "zustand";
import { persist } from "zustand/middleware";

type DialogStateItem<T = unknown> = {
	open: boolean;
	data?: T;
	persistOpen?: boolean;
};

type DialogState = {
	dialogs: Record<string, DialogStateItem>;

	openDialog: <T = unknown>(
		key: string,
		data?: T,
		persistOpen?: boolean,
	) => void;

	closeDialog: (key: string) => void;

	isOpen: (key: string) => boolean;

	getDialogData: <T = unknown>(key: string) => T | undefined;

	setDialogData: <T = unknown>(key: string, data: T) => void;
};

export const useDialogStore = create<DialogState>()(
	persist(
		(set, get) => ({
			dialogs: {},

			openDialog: <T>(key: string, data?: T, persistOpen = false) =>
				set((state) => ({
					dialogs: {
						...state.dialogs,
						[key]: {
							open: true,
							data,
							persistOpen,
						},
					},
				})),

			closeDialog: (key) =>
				set((state) => ({
					dialogs: {
						...state.dialogs,
						[key]: {
							open: false,
							data: undefined,
							persistOpen: false,
						},
					},
				})),

			isOpen: (key) => get().dialogs[key]?.open ?? false,

			getDialogData: <T>(key: string) => get().dialogs[key]?.data as T | undefined,

			setDialogData: <T>(key: string, data: T) =>
				set((state) => {
					const dialog = state.dialogs[key] ?? {
						open: false,
						persistOpen: false,
					};

					return {
						dialogs: {
							...state.dialogs,
							[key]: {
								...dialog,
								data,
							},
						},
					};
				}),
		}),
		{
			name: "dialog-store",
			partialize: (state) => ({
				dialogs: Object.fromEntries(
					Object.entries(state.dialogs).filter(([, dialog]) => dialog.persistOpen),
				),
			}),
		},
	),
);

export function useDialogOpen<T = unknown>({
	key,
	persistOpen = false,
}: {
	key: string;
	persistOpen?: boolean;
}) {
	const openDialog = useDialogStore((state) => state.openDialog);
	const closeDialog = useDialogStore((state) => state.closeDialog);
	const setDialogData = useDialogStore((state) => state.setDialogData);

	const isOpen = useDialogStore((state) => state.dialogs[key]?.open ?? false);

	const dialogData = useDialogStore(
		(state) => state.dialogs[key]?.data as T | undefined,
	);

	return {
		open: (data?: T) => openDialog(key, data, persistOpen),
		close: () => closeDialog(key),
		isOpen,
		dialogData,
		setDialogData: (data: T) => setDialogData(key, data),
	};
}
