import { useEffect } from "react";
import { useMyOrganizationsQuery } from "@/features/organization/hooks/query";
import { useOrgFrozenBlockedStore } from "@/stores";
import { parseLimitFreeze } from "../../helpers/over-limit";
import type { LimitFreeze } from "../../types/over-limit.types";

export interface LimitFreezeGate {
	organizationUuid: string;
	organizationName: string | null;
	isOwner: boolean;
	/** The live over list; null when only the refusal is known so far. */
	freeze: LimitFreeze | null;
}

/**
 * Whether the given workspace is frozen over a counted limit (P4), and who
 * the caller is. Two sources: the 403 `workspace_frozen_over_limit`
 * recorded by the api-client interceptor, and `limit_freeze` on the current
 * organization. Organization data fetched after the refusal wins, so a
 * lifted freeze releases the screen. A backend without limit freeze sends
 * neither, so nothing changes.
 */
export function useLimitFreezeGate(
	organizationUuid: string,
): LimitFreezeGate | null {
	const storedBlock = useOrgFrozenBlockedStore((state) => state.block);
	const clearBlock = useOrgFrozenBlockedStore((state) => state.clear);
	const { data, dataUpdatedAt, refetch } = useMyOrganizationsQuery();

	const current = (data?.data?.data ?? []).find(
		(item) => item.id === organizationUuid,
	);
	const fromCurrent = parseLimitFreeze(
		(current as { limit_freeze?: unknown } | undefined)?.limit_freeze,
	);

	const block =
		storedBlock && storedBlock.organizationUuid === organizationUuid
			? storedBlock
			: null;
	const currentIsFresh = !block || dataUpdatedAt >= (block.recordedAt ?? 0);
	const currentSaysLifted = fromCurrent === null && currentIsFresh;

	// Switching workspace invalidates a refusal recorded for another one.
	useEffect(() => {
		if (storedBlock && storedBlock.organizationUuid !== organizationUuid) {
			clearBlock();
		}
	}, [storedBlock, organizationUuid, clearBlock]);

	// A refetch showing the freeze lifted drops the stored refusal.
	useEffect(() => {
		if (block && currentSaysLifted) clearBlock();
	}, [block, currentSaysLifted, clearBlock]);

	const isFrozen = fromCurrent ? true : currentSaysLifted ? false : !!block;

	// While a frozen screen is shown, re-check when the user returns to the
	// tab (the Owner may have cleaned up or upgraded elsewhere).
	useEffect(() => {
		if (!isFrozen) return;
		const onFocus = () => {
			if (document.visibilityState === "visible") refetch();
		};
		window.addEventListener("focus", onFocus);
		document.addEventListener("visibilitychange", onFocus);
		return () => {
			window.removeEventListener("focus", onFocus);
			document.removeEventListener("visibilitychange", onFocus);
		};
	}, [isFrozen, refetch]);

	if (!isFrozen) return null;

	return {
		organizationUuid,
		organizationName: current?.name ?? block?.organizationName ?? null,
		// The refusal is resolved by the guard itself, so it wins.
		isOwner: block ? block.isOwner : false,
		freeze: fromCurrent ?? null,
	};
}
