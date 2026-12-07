import { getErrorCode, STORAGE_LIMIT_EXCEEDED } from "@package/api-client";

export const STORAGE_FULL_COPY =
	"Storage is full. Free up space or upgrade your plan.";

/** True when the server refused an upload for workspace storage (by code). */
export function isStorageFullError(error: unknown): boolean {
	return getErrorCode(error) === STORAGE_LIMIT_EXCEEDED;
}
