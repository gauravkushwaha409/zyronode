import type { StorageAlertLevel } from "../types/usage.types";

export const STORAGE_BANNER_COPY = {
	80: "Storage is almost full (80%). Free up space or upgrade your plan.",
	100: "Storage is full. New uploads are blocked until you free up space or upgrade.",
} as const;

const DISMISS_KEY_PREFIX = "zyronode:storage-banner-dismissed";

/** Minimal Web Storage surface, so the helpers run without a browser. */
type KeyValueStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/**
 * localStorage key of one dismissal: per user, per workspace and per level,
 * so a dismissed 80% banner comes back for another member, another workspace,
 * or a later rise to a different level.
 */
export function storageBannerDismissKey(
	userUuid: string,
	organizationUuid: string,
	level: StorageAlertLevel,
): string {
	return `${DISMISS_KEY_PREFIX}:${userUuid}:${organizationUuid}:${level}`;
}

/** Only the 80% warning can be dismissed; 100% stays until the level drops. */
export function isStorageBannerDismissible(level: StorageAlertLevel): boolean {
	return level === 80;
}

export function isStorageBannerVisible(
	level: StorageAlertLevel | undefined,
	dismissed: boolean,
): level is 80 | 100 {
	if (level === 100) return true;
	if (level === 80) return !dismissed;
	return false;
}

/** Storage can be missing or throw (private mode, blocked site data). */
export function readStorageBannerDismissed(
	storage: KeyValueStorage | undefined,
	key: string,
): boolean {
	try {
		return storage?.getItem(key) === "1";
	} catch {
		return false;
	}
}

export function writeStorageBannerDismissed(
	storage: KeyValueStorage | undefined,
	key: string,
): void {
	try {
		storage?.setItem(key, "1");
	} catch {
		// Not remembered; the banner is hidden for this visit only.
	}
}

/**
 * Forgets this member's dismissals in a workspace once storage is back under
 * 80%, so a later rise shows the warning again.
 */
export function clearStorageBannerDismissals(
	storage: KeyValueStorage | undefined,
	userUuid: string,
	organizationUuid: string,
): void {
	for (const level of [80, 100] as const) {
		try {
			storage?.removeItem(
				storageBannerDismissKey(userUuid, organizationUuid, level),
			);
		} catch {
			// Nothing to forget when storage is unavailable.
		}
	}
}

/** `window.localStorage` itself throws on access when site data is blocked. */
export function getBrowserStorage(): KeyValueStorage | undefined {
	try {
		return typeof window === "undefined" ? undefined : window.localStorage;
	} catch {
		return undefined;
	}
}
