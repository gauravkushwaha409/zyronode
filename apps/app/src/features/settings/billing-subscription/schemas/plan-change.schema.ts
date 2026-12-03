import { z } from "zod";

/** Result of an upgrade, a switch to yearly or completing a pending change. */
export const planChangeResultSchema = z.object({
	status: z.enum(["applied", "requires_action"]),
	client_secret: z.string().nullable(),
	subscription_uuid: z.string(),
	/** Still the OLD plan while `status` is `requires_action`. */
	plan_id: z.number(),
	subscription_status: z.string(),
});
