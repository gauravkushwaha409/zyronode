import type { DowngradeDeletionImpact } from "../types/subscription.types";

export const FREE_PLAN_SLUG = "free";

/** Spam and Archived conversations that applying the downgrade deletes. */
export function conversationsToDelete(impact: DowngradeDeletionImpact): number {
	return (
		impact.spam_conversations_to_delete + impact.archived_conversations_to_delete
	);
}

/**
 * The backend refuses a downgrade to Free that deletes content unless the
 * request acknowledges it; the same rule decides whether the dialog asks.
 */
export function requiresDeletionAcknowledgement(
	targetPlanSlug: string,
	impact: DowngradeDeletionImpact | null | undefined,
): boolean {
	return (
		targetPlanSlug === FREE_PLAN_SLUG &&
		impact != null &&
		conversationsToDelete(impact) > 0
	);
}

/** "1 conversation", "5 conversations". */
export function conversationCount(count: number): string {
	return `${count} ${count === 1 ? "conversation" : "conversations"}`;
}

/** "1 custom inbox", "3 custom inboxes". */
export function customInboxCount(count: number): string {
	return `${count} ${count === 1 ? "custom inbox" : "custom inboxes"}`;
}
