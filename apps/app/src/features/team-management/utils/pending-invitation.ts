const STORAGE_KEY = "pending_invitation_token";

/**
 * Remembers the invitation while the visitor logs in or creates an account.
 * The route guards send them back to it afterwards. Tab-scoped on purpose:
 * an old invitation must not take over a later visit.
 */
export function savePendingInvitation(token: string) {
	sessionStorage.setItem(STORAGE_KEY, token);
}

export function getPendingInvitation(): string | null {
	return sessionStorage.getItem(STORAGE_KEY);
}

export function clearPendingInvitation() {
	sessionStorage.removeItem(STORAGE_KEY);
}
