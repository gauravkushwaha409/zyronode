import { STORAGE_LIMIT_EXCEEDED } from "@package/api-client";
import { toast } from "@package/ui";
import {
	isStorageFullError,
	STORAGE_FULL_COPY,
} from "../../helpers/storage-full";
import { useRefreshUsage } from "./use-refresh-usage";

/**
 * Handles an upload the server refused because workspace storage is full:
 * shows the storage-full toast (one per burst, so a multi-file drop shows a
 * single message) and refreshes the billing usage rows so the Storage row
 * shows the current figure. Returns true when the error was handled, so the
 * caller skips its own generic failure message.
 */
export function useStorageFullRefusal() {
	const refreshUsage = useRefreshUsage();
	return (error: unknown): boolean => {
		if (!isStorageFullError(error)) return false;
		toast.error(STORAGE_FULL_COPY, { id: STORAGE_LIMIT_EXCEEDED });
		refreshUsage();
		return true;
	};
}
