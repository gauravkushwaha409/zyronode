import { z } from "zod";

/** How the Facebook login ended. The server adds it to the address of the page. */
export const pluginsSearchSchema = z.object({
	facebook: z
		.enum([
			"connected",
			"cancelled",
			"permission_missing",
			"no_pages",
			"page_taken",
			"failed",
		])
		.optional()
		.catch(undefined),
});

export type FacebookLoginResult = NonNullable<
	z.infer<typeof pluginsSearchSchema>["facebook"]
>;
