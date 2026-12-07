import { useQuery } from "@package/query";
import { CONFIG } from "@/config";
import { organizationApiService } from "../../services";
import type { OrganizationSubscriptionQuery } from "../../types";

export function useCurrentOrganizationSubscriptionQuery(
	organizationId: string,
) {
	return useQuery<
		OrganizationSubscriptionQuery.AxiosResponse,
		OrganizationSubscriptionQuery.ErrorResponse
	>(
		CONFIG.QUERY_KEY.ORGANIZATION.CURRENT_SUBSCRIPTION(organizationId),
		() => organizationApiService.getCurrentSubscription(organizationId),
		undefined,
		{ enabled: Boolean(organizationId) },
	);
}
