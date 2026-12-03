import { useMutation } from "@package/query";
import { CONFIG } from "@/config";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { CancelCheckoutAttemptMutation } from "../../types/checkout.types";

export function useCancelCheckoutAttemptMutation() {
	return useMutation<
		CancelCheckoutAttemptMutation.AxiosResponseType,
		CancelCheckoutAttemptMutation.ErrorResponseType,
		CancelCheckoutAttemptMutation.Payload
	>((payload) => billingSubscriptionApiService.cancelCheckoutAttempt(payload), {
		invalidateKeys: [
			CONFIG.QUERY_KEY.BILLING.CURRENT_CHECKOUT_ATTEMPT,
			CONFIG.QUERY_KEY.BILLING.CURRENT_SUBSCRIPTION,
			CONFIG.QUERY_KEY.BILLING.USAGE,
			CONFIG.QUERY_KEY.BILLING.UPCOMING_INVOICE,
		],
	});
}
