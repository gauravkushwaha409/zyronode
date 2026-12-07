import { z } from "zod";

/** Bytes per storage category; only the `storage_mb` row carries it. */
export const storageBreakdownSchema = z.object({
	attachments: z.number(),
	knowledge: z.number(),
	recordings: z.number(),
	sounds: z.number(),
});

/**
 * How a usage row is counted: a live total (`counted`), this usage period
 * (`monthly`), today (`daily`), or a per-chat cap and a retention period,
 * which have no single usage figure (`used` is null).
 */
export const usageKindSchema = z.enum([
	"counted",
	"monthly",
	"daily",
	"per_conversation",
	"retention",
]);

/**
 * One metered row of `GET /billing/subscriptions/usage`. For `storage_mb`,
 * `used` and `limit` are bytes; `limit` is null when the plan is unlimited.
 * `used` is null for `per_conversation` and `retention` rows.
 */
export const usageRowSchema = z.object({
	key: z.string(),
	kind: usageKindSchema,
	used: z.number().nullable(),
	limit: z.number().nullable(),
	unlimited: z.boolean(),
	over_limit: z.boolean(),
	breakdown: storageBreakdownSchema.optional(),
});

/**
 * Workspace storage warning level, computed live by the server from used /
 * limit: 0 below 80%, 80 from 80%, 100 at or over the limit.
 */
export const storageAlertLevelSchema = z.union([
	z.literal(0),
	z.literal(80),
	z.literal(100),
]);

/**
 * `GET /billing/storage/check`: the bytes fit. A refusal is 403
 * `STORAGE_LIMIT_EXCEEDED` (no figures), not `can_store: false`.
 */
export const storageCheckSchema = z.object({
	can_store: z.boolean(),
});

export const usageSchema = z.object({
	rows: z.array(usageRowSchema),
	storage_alert_level: storageAlertLevelSchema,
});
