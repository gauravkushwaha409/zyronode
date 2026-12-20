import { z } from "zod";

export const behaviorFormSchema = z.object({
	participation_mode: z.enum(["AI_FIRST", "HUMAN_FIRST", "OFF"]),
	human_first_wait_seconds: z.string().optional(),
	greeting_enabled: z.boolean(),
	greeting_text: z.string().optional(),
});

export type BehaviorFormSchema = z.infer<typeof behaviorFormSchema>;
