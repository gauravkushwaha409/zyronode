import type { APIError, ApiResponse } from "@package/api-client";
import { useQuery } from "@package/query";
import { CONFIG } from "@/config";
import { aiBehaviorApiService } from "../../services";
import type { AiBehavior } from "../../types";

export function useGetBehaviorQuery(organizationId: string) {
	return useQuery<ApiResponse<AiBehavior>, APIError>(
		CONFIG.QUERY_KEY.AI_BEHAVIOR.BEHAVIOR(organizationId),
		() => aiBehaviorApiService.getBehavior(organizationId),
		undefined,
		{
			enabled: Boolean(organizationId),
			// The behavior page must load the saved values on mount, so always
			// treat the cached entry as stale.
			staleTime: 0,
			refetchOnMount: true,
		},
	);
}
