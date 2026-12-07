import { z } from "zod";

/**
 * The counted limits that can freeze a workspace and that a downgrade is
 * checked against (P4): team members, knowledge articles, open tickets,
 * connected websites and custom inboxes. Storage, monthly and daily counters
 * and log retention never freeze.
 */
export const freezableLimitKeySchema = z.enum([
	"agents",
	"knowledge_articles_limit",
	"tickets",
	"websites",
	"custom_inboxes",
]);

/** One limit a frozen workspace is over, recomputed live by the server. */
export const limitFreezeOverItemSchema = z.object({
	key: z.string(),
	used: z.number(),
	limit: z.number(),
});

/**
 * `limit_freeze` on `GET /organizations/current`: null when the workspace is
 * not frozen. Absent on a backend older than P4.
 */
export const limitFreezeSchema = z.object({
	frozen_at: z.string(),
	over: z.array(limitFreezeOverItemSchema),
	/**
	 * True when the freeze came with the end of a free trial. Absent on a
	 * backend older than the trial freeze, read as false.
	 */
	after_trial_end: z.boolean().optional(),
});

/** Who the refused caller is, as the freeze gate resolves it. */
const limitFreezeGuardDetailsSchema = z.object({
	is_owner: z.boolean().optional(),
	role_key: z.string().nullable().optional(),
	organization_name: z.string().nullable().optional(),
});

/**
 * `errors` of the 403 `workspace_frozen_over_limit`: who the caller is sits
 * in `details`, as for the other access-guard codes.
 */
export const workspaceFrozenErrorsSchema = z.object({
	code: z.literal("workspace_frozen_over_limit"),
	details: limitFreezeGuardDetailsSchema.optional(),
});

/** One limit the workspace's live usage is over on the target plan. */
export const overLimitFeatureSchema = z.object({
	feature_key: z.string(),
	used_value: z.number(),
	new_limit: z.number(),
});

/** `errors` of the 422 `downgrade_over_limit` on schedule downgrade. */
export const downgradeOverLimitErrorsSchema = z.object({
	code: z.literal("downgrade_over_limit"),
	over_limit_features: z.array(overLimitFeatureSchema),
});
