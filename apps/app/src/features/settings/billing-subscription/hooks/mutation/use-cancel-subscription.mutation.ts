import { useMutation } from "@package/query";
import { toast } from "@package/ui";
import { CONFIG } from "@/config";
import { billingMutationErrorCopy } from "../../helpers/billing-access-errors";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { CancelSubscriptionMutation } from "../../types/subscription.types";

export function useCancelSubscriptionMutation() {
	return useMutation<
		CancelSubscriptionMutation.AxiosResponseType,
		CancelSubscriptionMutation.ErrorResponseType,
		CancelSubscriptionMutation.Payload | undefined
	>((payload) => billingSubscriptionApiService.cancelSubscription(payload), {
		invalidateKeys: [
			CONFIG.QUERY_KEY.BILLING.CURRENT_SUBSCRIPTION,
			CONFIG.QUERY_KEY.BILLING.USAGE,
			CONFIG.QUERY_KEY.BILLING.UPCOMING_INVOICE,
		],
		onSuccess: () => {
			toast.success("Subscription cancellation scheduled");
		},
		onError: (error) => {
			const copy = billingMutationErrorCopy(
				error,
				"Failed to cancel subscription",
			);
			if (copy) toast.error(copy);
		},
	});
}
