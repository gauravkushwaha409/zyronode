import { useQuery } from "@package/query";
import { CONFIG } from "@/config";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { PlanListQuery } from "../../types/plan.types";

export function useListBillingPlans(options?: { enabled?: boolean }) {
	return useQuery<
		PlanListQuery.AxiosResponseType,
		PlanListQuery.ErrorResponseType
	>(
		CONFIG.QUERY_KEY.BILLING.PLANS,
		() => billingSubscriptionApiService.listPlans(),
		{},
		options,
	);
}
