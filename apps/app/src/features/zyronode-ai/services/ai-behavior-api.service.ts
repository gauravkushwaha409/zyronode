import { type AxiosRequestConfig, BaseAPIService } from "@package/api-client";
import { CONFIG } from "@/config";
import { apiClient } from "@/lib";
import type { AiBehaviorApi } from "../types";

class AiBehaviorApiService extends BaseAPIService {
	/**
	 * Reads an organization's AI behavior settings; the server falls back to
	 * defaults when nothing has been saved yet.
	 */
	async getBehavior(
		organizationId: string,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		return super.get<
			AiBehaviorApi.ServerResponseType["data"],
			AiBehaviorApi.AxiosResponseType
		>(CONFIG.ENDPOINTS.AI.BEHAVIOR, {
			params: { organizationId },
			...axiosConfiguration,
		});
	}

	/** Creates or updates an organization's AI behavior settings. */
	async updateBehavior(
		payload: AiBehaviorApi.UpdatePayload,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		return super.put<AiBehaviorApi.UpdatePayload>(
			CONFIG.ENDPOINTS.AI.BEHAVIOR,
			payload,
			axiosConfiguration,
		);
	}
}

export const aiBehaviorApiService = new AiBehaviorApiService(apiClient);
