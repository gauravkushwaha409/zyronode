import { z } from "zod";

export const behaviorFormSchema = z.object({
	master_enabled: z.boolean(),
	participation_mode: z.enum(["AI_FIRST", "HUMAN_FIRST", "OFF"]),
	human_first_wait_seconds: z.coerce.number().int().min(1).max(3600).optional(),
	greeting_enabled: z.boolean(),
	greeting_text: z.string().optional(),
});

export type BehaviorFormSchema = z.infer<typeof behaviorFormSchema>;
