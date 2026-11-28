/**
 * Signals that the server refused a request with a permission-denied code,
 * so the auth query can be refreshed. Carries the `errors.code`, so a feature
 * can react to its own codes (billing). Framework-free so the axios
 * interceptor can raise it.
 */
const target = new EventTarget();
const EVENT = "permission-denied";

/**
 * Notifies that a permission was denied.
 * @param code The error code indicating the permission denial.
 */
export function notifyPermissionDenied(code: string): void {
	target.dispatchEvent(new CustomEvent<string>(EVENT, { detail: code }));
}

export function onPermissionDenied(
	listener: (code: string) => void,
): () => void {
	const handler = (event: Event) =>
		listener((event as CustomEvent<string>).detail);
	target.addEventListener(EVENT, handler);
	return () => target.removeEventListener(EVENT, handler);
}
