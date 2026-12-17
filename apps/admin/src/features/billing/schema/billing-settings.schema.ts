import { z } from "zod";

export const settingsSchema = z.object({
	defaultPlanId: z.string().min(1, "Default plan is required"),
	trialPlanId: z.string().min(1, "Trial plan is required"),
});

export type SettingsFormSchema = z.infer<typeof settingsSchema>;
