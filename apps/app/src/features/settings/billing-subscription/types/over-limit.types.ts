import type { z } from "zod";
import type {
	downgradeOverLimitErrorsSchema,
	freezableLimitKeySchema,
	limitFreezeOverItemSchema,
	limitFreezeSchema,
	overLimitFeatureSchema,
	workspaceFrozenErrorsSchema,
} from "../schemas/over-limit.schema";

export type FreezableLimitKey = z.infer<typeof freezableLimitKeySchema>;
export type LimitFreezeOverItem = z.infer<typeof limitFreezeOverItemSchema>;
export type LimitFreeze = z.infer<typeof limitFreezeSchema>;
export type WorkspaceFrozenErrors = z.infer<typeof workspaceFrozenErrorsSchema>;
export type OverLimitFeature = z.infer<typeof overLimitFeatureSchema>;
export type DowngradeOverLimitErrors = z.infer<
	typeof downgradeOverLimitErrorsSchema
>;

/** One limit over, in the shape both the cleanup screen and popup render. */
export interface OverLimitEntry {
	key: string;
	used: number;
	limit: number;
}
