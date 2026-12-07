import { useForm } from "@package/form";
import {
	type CancelSubscriptionFormValues,
	cancelSubscriptionSchema,
} from "../../schemas/cancel-subscription.schema";

export function useCancelSubscriptionForm() {
	const form = useForm<CancelSubscriptionFormValues>({
		schema: cancelSubscriptionSchema,
		defaultValues: {
			reasons: [],
			otherReason: "",
		},
	});

	return { form };
}
