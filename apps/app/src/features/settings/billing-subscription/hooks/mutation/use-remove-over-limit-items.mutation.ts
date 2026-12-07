import { useInvalidates, useMutation } from "@package/query";
import { useParams } from "@tanstack/react-router";
import { CONFIG } from "@/config";
import type { FreezableLimitKey } from "../../types/over-limit.types";

export interface RemoveOverLimitItemsVariables {
	key: FreezableLimitKey;
	/** Members: the organization member uuid. Others: the item's uuid. */
	ids: string[];
}

export interface RemoveOverLimitItemsResult {
	removed: number;
	failed: number;
	/** The server's line for the first failure, shown as given. */
	firstError: string | null;
}

/**
 * The single-item removal each freezable limit's cleanup reuses. The
 * cleanup backends (articles, tickets, websites, inbox categories, member
 * deactivation) do not exist in zyronode yet, so every key rejects until
 * they land; the screen counts that as a failed removal.
 */
const REMOVE: Record<FreezableLimitKey, (id: string) => Promise<unknown>> = {
	agents: () =>
		Promise.reject(new Error("Member deactivation is not available yet")),
	knowledge_articles_limit: () =>
		Promise.reject(new Error("Knowledge articles are not available yet")),
	tickets: () => Promise.reject(new Error("Tickets are not available yet")),
	websites: () =>
		Promise.reject(new Error("Connected websites are not available yet")),
	custom_inboxes: () =>
		Promise.reject(new Error("Inbox categories are not available yet")),
};

/** The failed request's response, read structurally (any API error). */
function responseOf(
	error: unknown,
): { status?: number; data?: { error?: string } } | undefined {
	if (typeof error !== "object" || error === null) return undefined;
	return (error as { response?: { status?: number; data?: { error?: string } } })
		.response;
}

/**
 * Removes the selected items of one over limit on the frozen-workspace
 * cleanup screen. There are no bulk endpoints: the single-item calls run in
 * sequence. A 404 means the item is already gone (a retry), so it counts as
 * removed. The organization list (its `limit_freeze`) is refetched after
 * each removal; usage and the lists refresh at the end.
 */
export function useRemoveOverLimitItemsMutation() {
	const { organization } = useParams({ strict: false });
	const organizationUuid = organization ?? "";
	const { invalidateMany } = useInvalidates();

	return useMutation<
		RemoveOverLimitItemsResult,
		Error,
		RemoveOverLimitItemsVariables
	>(
		async ({ key, ids }) => {
			const result: RemoveOverLimitItemsResult = {
				removed: 0,
				failed: 0,
				firstError: null,
			};
			for (const id of ids) {
				try {
					await REMOVE[key](id);
					result.removed += 1;
					await invalidateMany([CONFIG.QUERY_KEY.ORGANIZATION.MY]).catch(
						() => undefined,
					);
				} catch (error) {
					const response = responseOf(error);
					if (response?.status === 404) {
						result.removed += 1;
						continue;
					}
					console.error("Over-limit cleanup removal failed", {
						key,
						id,
					});
					result.failed += 1;
					result.firstError ??=
						response?.data?.error ?? (error instanceof Error ? error.message : null);
				}
			}
			return result;
		},
		{
			invalidateKeys: [
				CONFIG.QUERY_KEY.ORGANIZATION.MY,
				CONFIG.QUERY_KEY.BILLING.USAGE,
				CONFIG.QUERY_KEY.ORGANIZATION.MEMBERS(organizationUuid),
			],
		},
	);
}
