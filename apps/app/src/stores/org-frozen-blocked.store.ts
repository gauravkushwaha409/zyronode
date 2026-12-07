import { create } from "zustand";

export interface OrgFrozenBlock {
	organizationUuid: string | null;
	organizationName: string | null;
	/** The caller's Role key, from the refusal's details. */
	roleKey: string | null;
	isOwner: boolean;
	/** Set by `setBlock`; lets current-organisation data fetched afterwards
	 * supersede it. */
	recordedAt?: number;
}

interface OrgFrozenBlockedStore {
	block: OrgFrozenBlock | null;
	setBlock: (block: OrgFrozenBlock) => void;
	clear: () => void;
}

/**
 * Set by the api-client interceptor when the access guard rejects a request
 * with `workspace_frozen_over_limit`: the workspace is over a counted limit
 * of its plan (P4) and only the Owner may clean it up.
 */
export const useOrgFrozenBlockedStore = create<OrgFrozenBlockedStore>(
	(set) => ({
		block: null,
		setBlock: (block) => set({ block: { ...block, recordedAt: Date.now() } }),
		clear: () => set({ block: null }),
	}),
);
