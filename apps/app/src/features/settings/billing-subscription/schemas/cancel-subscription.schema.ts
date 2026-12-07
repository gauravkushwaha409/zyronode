import z from "zod";

/**
 * Reason keys the backend stores with a cancellation (its
 * `CancellationReason` enum): the snake_case of each label below.
 */
export const cancellationReasonSchema = z.enum([
	"too_expensive_for_our_volume",
	"missing_a_feature_we_need",
	"moving_to_another_tool",
	"support_volume_dropped",
	"something_else",
	"unsatisfied",
]);

export type CancellationReason = z.infer<typeof cancellationReasonSchema>;

export const CANCELLATION_REASON_LABELS: Record<CancellationReason, string> = {
	too_expensive_for_our_volume: "Too expensive for our volume",
	missing_a_feature_we_need: "Missing a feature we need",
	moving_to_another_tool: "Moving to another tool",
	support_volume_dropped: "Support volume dropped",
	something_else: "Something else",
	unsatisfied: "Unsatisfied",
};

export const cancelSubscriptionSchema = z.object({
	reasons: z
		.array(cancellationReasonSchema)
		.min(1, "Please select at least one reason"),
	otherReason: z.string().max(500, "Cannot exceed 500 characters").optional(),
});

export type CancelSubscriptionFormValues = z.infer<
	typeof cancelSubscriptionSchema
>;

/** Body of `POST /billing/subscriptions/cancel` (all optional server-side). */
export const cancelSubscriptionPayloadSchema = z.object({
	reasons: z.array(cancellationReasonSchema).max(6),
	other_text: z.string().max(1000).nullable(),
});

export type CancelSubscriptionPayload = z.infer<
	typeof cancelSubscriptionPayloadSchema
>;
