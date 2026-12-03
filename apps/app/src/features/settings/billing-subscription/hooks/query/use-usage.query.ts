import { useQuery } from "@package/query";
import { CONFIG } from "@/config";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { UsageQuery } from "../../types/usage.types";

/**
 * Metered usage rows. The server computes them live; the client treats them
 * as stale after 60 seconds. A refused read (no billing access) is not retried.
 */
export function useUsage(options?: { enabled?: boolean }) {
	return useQuery<UsageQuery.AxiosResponseType, UsageQuery.ErrorResponseType>(
		CONFIG.QUERY_KEY.BILLING.USAGE,
		() => billingSubscriptionApiService.getUsage(),
		{},
		{
			...options,
			retry: false,
			staleTime: 1000 * 60,
			refetchOnMount: true,
		},
	);
}
