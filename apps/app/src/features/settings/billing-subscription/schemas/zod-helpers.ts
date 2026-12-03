import { z } from "zod";

/** Local equivalents of the chatboq `@package/schema` helpers the billing schemas use. */

export const email = z
	.string()
	.trim()
	.toLowerCase()
	.min(1, "Email is required")
	.max(254, "Email is too long")
	.email("Please enter a valid email address")
	.refine(
		(value) => !value.includes(".."),
		"Email cannot contain consecutive dots",
	)
	.refine((value) => {
		const [, domain] = value.split("@");
		return domain?.includes(".");
	}, "Email must contain a valid domain");

const optionalString = <T extends z.ZodTypeAny>(schema: T) =>
	z.preprocess((val) => (val === "" ? undefined : val), schema.optional());

export const makeOptional = optionalString;
