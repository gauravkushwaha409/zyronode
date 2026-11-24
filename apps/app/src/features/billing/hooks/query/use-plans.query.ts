import type { APIError } from "@package/api-client";
import { useQuery } from "@package/query";
import { CONFIG } from "@/config";
import { billingApiService } from "../../services";
import type { PlansAxiosResponse } from "../../types";

export function usePlansQuery() {
	return useQuery<PlansAxiosResponse, APIError>(
		CONFIG.QUERY_KEY.ORGANIZATION.PLANS,
		() => billingApiService.listPlans(),
	);
}
