import { type AxiosRequestConfig, BaseAPIService } from "@package/api-client";
import { CONFIG } from "@/config";
import { apiClient } from "@/lib";
import type { AiBehaviorApi } from "../types";

class AiBehaviorApiService extends BaseAPIService {
	/**
	 * Reads the active organization's AI behavior settings; the server falls back to
	 * defaults when nothing has been saved yet.
	 */
	async getBehavior(
		axiosConfiguration?: AxiosRequestConfig,
	) {
		return super.get<
			AiBehaviorApi.ServerResponseType["data"],
			AiBehaviorApi.AxiosResponseType
		>(CONFIG.ENDPOINTS.AI.BEHAVIOR, axiosConfiguration);
	}

	/** Creates or updates the active organization's AI behavior settings. */
	async updateBehavior(
		payload: Omit<AiBehaviorApi.UpdatePayload, "organizationId">,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		return super.put<Omit<AiBehaviorApi.UpdatePayload, "organizationId">>(
			CONFIG.ENDPOINTS.AI.BEHAVIOR,
			payload,
			axiosConfiguration,
		);
	}
}

export const aiBehaviorApiService = new AiBehaviorApiService(apiClient);
