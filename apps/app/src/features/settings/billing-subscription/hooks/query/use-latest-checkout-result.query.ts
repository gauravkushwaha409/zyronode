import { useQuery } from "@package/query";
import { CONFIG } from "@/config";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { LatestCheckoutResultQuery } from "../../types/checkout.types";

/**
 * How the workspace's last paid checkout ended for its card (saved, already
 * saved, or not saved because 3 cards were on file). Read once the plan is
 * confirmed, always fresh: the card is saved by the same event that activates
 * the plan.
 */
export function useLatestCheckoutResult(options?: { enabled?: boolean }) {
	return useQuery<
		LatestCheckoutResultQuery.AxiosResponseType,
		LatestCheckoutResultQuery.ErrorResponseType
	>(
		CONFIG.QUERY_KEY.BILLING.LATEST_CHECKOUT_RESULT,
		() => billingSubscriptionApiService.getLatestCheckoutResult(),
		{},
		{ staleTime: 0, refetchOnMount: "always", ...options },
	);
}
