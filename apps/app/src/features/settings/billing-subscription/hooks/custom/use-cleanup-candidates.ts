import { useParams } from "@tanstack/react-router";
import { useMemo } from "react";
import { useOrganizationMembersQuery } from "@/features/team-management";

/** One item the Owner may pick for removal on the cleanup screen. */
export interface CleanupCandidate {
	/** What the single-item removal takes. */
	id: string;
	title: string;
	subtitle?: string | null;
}

export interface CleanupCandidates {
	items: CleanupCandidate[];
	isPending: boolean;
	isError: boolean;
	/** More exist than the first page lists. */
	hasMore: boolean;
}

const EMPTY: CleanupCandidates = {
	items: [],
	isPending: false,
	isError: false,
	hasMore: false,
};

/** Active members except Owners (an Owner cannot be deactivated here). */
export function useMemberCandidates(): CleanupCandidates {
	const { organization } = useParams({ strict: false });
	const query = useOrganizationMembersQuery(organization ?? "");
	const members = query.data?.data?.data;
	const items = useMemo(
		() =>
			(members ?? [])
				.filter((member) => member.role?.name !== "Owner")
				.map((member) => ({
					id: member.user.id,
					title: [member.user.firstName, member.user.lastName]
						.filter(Boolean)
						.join(" "),
					subtitle: member.role?.name ?? member.user.email,
				})),
		[members],
	);
	return {
		items,
		isPending: query.isPending,
		isError: query.isError,
		hasMore: false,
	};
}

/** Knowledge articles are not a zyronode feature yet. */
export function useArticleCandidates(): CleanupCandidates {
	return EMPTY;
}

/** Tickets: not a cleanup target until the ticket feature lands here. */
export function useOpenTicketCandidates(): CleanupCandidates {
	return EMPTY;
}

/** Connected websites are not a zyronode feature yet. */
export function useWebsiteCandidates(): CleanupCandidates {
	return EMPTY;
}

/** Custom inbox categories are not queryable yet. */
export function useCustomInboxCandidates(): CleanupCandidates {
	return EMPTY;
}
