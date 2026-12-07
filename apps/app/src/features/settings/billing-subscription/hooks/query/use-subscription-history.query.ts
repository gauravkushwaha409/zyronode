import { useQuery } from "@package/query";
import { CONFIG } from "@/config";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { SubscriptionHistoryQuery } from "../../types/subscription-history.types";

export function useSubscriptionHistoryQuery() {
	return useQuery<
		SubscriptionHistoryQuery.AxiosResponseType,
		SubscriptionHistoryQuery.ErrorResponseType
	>(
		CONFIG.QUERY_KEY.BILLING.SUBSCRIPTION_HISTORY,
		() => billingSubscriptionApiService.listSubscriptionHistory({ limit: 100 }),
		{},
	);
}
