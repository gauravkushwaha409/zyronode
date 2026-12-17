import { z } from "zod";

export const organizationOnboardingSchema = z.object({
	name: z.string().min(1, "organization name is required"),
	domain: z
		.string()
		.min(1, "domain is required")
		.regex(
			/^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/,
			"Please enter a valid domain (e.g., company.com)",
		),
	description: z.string().optional(),
});

export type OrganizationOnboardingSchema = z.infer<
	typeof organizationOnboardingSchema
>;
