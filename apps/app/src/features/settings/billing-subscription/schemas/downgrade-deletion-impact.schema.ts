import { z } from "zod";

/**
 * What a downgrade to Free deletes and moves, as the backend counts it for the
 * organization (live conversations and inboxes only). Mirrors
 * `DowngradeDeletionImpactSchema` of the downgrade preview.
 */
export const downgradeDeletionImpactSchema = z.object({
	spam_conversations_to_delete: z.number(),
	archived_conversations_to_delete: z.number(),
	conversations_moving_to_general: z.number(),
	custom_inboxes_to_remove: z.number(),
});
