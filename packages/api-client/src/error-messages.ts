import type { APIError } from "./types";

/**
 * The human-readable messages in an error envelope's `errors` object, keyed
 * as the backend keyed them (a field name, a step id, ...).
 *
 * `error_code` is left out: it is the machine-readable code a client
 * branches on (e.g. `INSUFFICIENT_PERMISSION`), never copy for the user --
 * the envelope's top-level `error` already says the same thing in words.
 */
export function getErrorMessages(errors: unknown): Record<string, string> {
	if (!errors || typeof errors !== "object") return {};
	return Object.fromEntries(
		Object.entries(errors).filter(
			(entry): entry is [string, string] =>
				entry[0] !== "code" && typeof entry[1] === "string" && !!entry[1],
		),
	);
}

/** `error_code` of an upload refused because the workspace storage is full. */
export const STORAGE_LIMIT_EXCEEDED = "STORAGE_LIMIT_EXCEEDED";

/**
 * `error_code` of a message send refused because its conversation already
 * holds the plan's shared files per conversation.
 */
export const FILE_SHARE_LIMIT_REACHED = "file_share_limit_reached";

/**
 * The machine-readable `error_code` of a failed request's error envelope,
 * or undefined when the failure carries none (network error, no envelope).
 * Branch on this, never on the envelope's human-readable `error` message.
 */
export function getErrorCode(error: unknown): string | undefined {
	const apiError = error as
		| Pick<APIError<string>, "response">
		| null
		| undefined;
	return apiError?.response?.data?.error_code ?? undefined;
}
