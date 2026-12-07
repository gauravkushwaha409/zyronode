import { z } from "zod";

/**
 * The price fields of the current subscription. `price_paid` is what the
 * workspace paid for the period it is in: the price before a plan price
 * change until the first renewal at the new price is paid. Absent on an
 * older backend.
 */
export const currentSubscriptionPriceSchema = z.object({
	price_paid: z.number().nullable().optional(),
});
