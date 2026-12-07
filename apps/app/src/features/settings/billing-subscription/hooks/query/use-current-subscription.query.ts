import { useQuery } from "@package/query";
import { CONFIG } from "@/config";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { CurrentSubscriptionQuery } from "../../types/subscription.types";

export function useCurrentSubscription(options?: {
	refetchInterval?: number | false;
	enabled?: boolean;
	refetchOnMount?: boolean | "always";
}) {
	return useQuery<
		CurrentSubscriptionQuery.AxiosResponseType,
		CurrentSubscriptionQuery.ErrorResponseType
	>(
		CONFIG.QUERY_KEY.BILLING.CURRENT_SUBSCRIPTION,
		() => billingSubscriptionApiService.getCurrentSubscription(),
		{},
		options,
	);
}
