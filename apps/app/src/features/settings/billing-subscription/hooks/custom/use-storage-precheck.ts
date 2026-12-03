import { useCheckStorageMutation } from "../mutation/use-check-storage.mutation";
import { useStorageFullRefusal } from "./use-storage-full-refusal";

/**
 * Checks workspace storage before a file is uploaded through an endpoint that
 * does not check it itself, so a full workspace is reported when the file is
 * picked. `canStore` resolves false only when storage is full (the toast is
 * shown and usage refreshed); any other failure of the check resolves true,
 * leaving the server's own check on save as the final guard.
 */
export function useStoragePrecheck() {
	const check = useCheckStorageMutation();
	const handleStorageFull = useStorageFullRefusal();

	const canStore = async (sizeBytes: number): Promise<boolean> => {
		try {
			await check.mutateAsync({ size_bytes: sizeBytes });
			return true;
		} catch (error) {
			return !handleStorageFull(error);
		}
	};

	return { canStore, isPending: check.isPending };
}
