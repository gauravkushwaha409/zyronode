import { useQuery } from "@package/query";
import { CONFIG } from "@/config";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { WorkspacePlanListQuery } from "../../types/plan.types";

/** The plans with `can_purchase` for this workspace (needs billing access). */
export function useListWorkspacePlans(options?: { enabled?: boolean }) {
	return useQuery<
		WorkspacePlanListQuery.AxiosResponseType,
		WorkspacePlanListQuery.ErrorResponseType
	>(
		CONFIG.QUERY_KEY.BILLING.WORKSPACE_PLANS,
		() => billingSubscriptionApiService.listWorkspacePlans(),
		{},
		options,
	);
}
