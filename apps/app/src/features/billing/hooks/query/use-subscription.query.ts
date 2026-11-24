import type { APIError } from "@package/api-client";
import { useQuery } from "@package/query";
import { CONFIG } from "@/config";
import { billingApiService } from "../../services";
import type { SubscriptionAxiosResponse } from "../../types";

export function useSubscriptionQuery(organizationId: string) {
	return useQuery<SubscriptionAxiosResponse, APIError>(
		CONFIG.QUERY_KEY.ORGANIZATION.SUBSCRIPTION(organizationId),
		() => billingApiService.getSubscription(organizationId),
		undefined,
		{ enabled: Boolean(organizationId) },
	);
}
