import { z } from "zod";

/** The Roles the lock page lists: the Owner and active Billing members. */
export const billingContactRoleKeySchema = z.enum(["owner", "billing"]);

/**
 * One person who can change billing, by display name and Role only. The
 * server never sends an email, a member uuid or any billing data here.
 */
export const billingContactSchema = z.object({
	name: z.string(),
	role: z.object({
		key: billingContactRoleKeySchema,
		name: z.string(),
	}),
});

/**
 * `GET /billing/access/contacts`: the Owner first, then Billing members, plus
 * the caller's own access-request hold. Both times (ISO 8601) are non-null
 * only while the caller's latest request is under 24 hours old; null means
 * the caller may send a request.
 */
export const billingAccessContactsSchema = z.object({
	contacts: z.array(billingContactSchema),
	last_requested_at: z.string().nullable(),
	next_request_at: z.string().nullable(),
});

/**
 * `POST /billing/access/requests` (no body). A repeat inside 24 hours returns
 * the first request's times and sends nothing, so retries are harmless.
 */
export const billingAccessRequestResultSchema = z.object({
	status: z.literal("sent"),
	requested_at: z.string(),
	next_request_at: z.string(),
});

/** `POST /billing/access/viewed`: one client uuid per page open. */
export const billingViewedRequestSchema = z.object({
	view_id: z.string().uuid(),
});

/** `recorded` is false for a caller without View billing; it never refuses. */
export const billingViewedResultSchema = z.object({
	recorded: z.boolean(),
});

/** The billing access guard's 403 codes (`error_code`). */
export const billingAccessErrorCodeSchema = z.enum([
	"billing_view_required",
	"billing_manage_required",
	"billing_access_removed",
]);
