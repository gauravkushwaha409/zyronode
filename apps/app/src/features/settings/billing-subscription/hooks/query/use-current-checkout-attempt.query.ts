import { useQuery } from "@package/query";
import { CONFIG } from "@/config";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { CurrentCheckoutAttemptQuery } from "../../types/checkout.types";

/**
 * The workspace's open checkout attempt, or `null`. Always refetched on
 * mount and on window focus so the "Payment pending" card disappears when
 * the attempt closes elsewhere (webhook, expiry, a colleague).
 */
export function useCurrentCheckoutAttempt(options?: { enabled?: boolean }) {
	return useQuery<
		CurrentCheckoutAttemptQuery.AxiosResponseType,
		CurrentCheckoutAttemptQuery.ErrorResponseType
	>(
		CONFIG.QUERY_KEY.BILLING.CURRENT_CHECKOUT_ATTEMPT,
		() => billingSubscriptionApiService.getCurrentCheckoutAttempt(),
		{},
		{
			staleTime: 0,
			refetchOnMount: "always",
			refetchOnWindowFocus: true,
			...options,
		},
	);
}
