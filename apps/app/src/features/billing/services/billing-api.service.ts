import {
	type ApiResponse,
	type AxiosRequestConfig,
	BaseAPIService,
} from "@package/api-client";
import { CONFIG } from "@/config";
import { apiClient } from "@/lib";
import type {
	OrganizationSubscription,
	Plan,
	PlansAxiosResponse,
	SubscriptionAxiosResponse,
	UpdateSubscriptionPayload,
} from "../types";

class BillingApiService extends BaseAPIService {
	async createCheckoutSession(
		organizationId: string,
		payload: { planId: string; interval: "month" | "year" },
	) {
		return super.post<
			{ url: string },
			ApiResponse<{ url: string }>,
			{ planId: string; interval: "month" | "year" }
		>(CONFIG.ENDPOINTS.BILLING.CHECKOUT(organizationId), payload);
	}

	async createPortalSession(organizationId: string) {
		return super.post<{ url: string }, ApiResponse<{ url: string }>>(
			CONFIG.ENDPOINTS.BILLING.PORTAL(organizationId),
		);
	}

	async listPlans(axiosConfiguration?: AxiosRequestConfig) {
		return super.get<Plan[], PlansAxiosResponse>(
			CONFIG.ENDPOINTS.ORGANIZATION.PLANS,
			axiosConfiguration,
		);
	}

	async getSubscription(
		organizationId: string,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		return super.get<OrganizationSubscription, SubscriptionAxiosResponse>(
			CONFIG.ENDPOINTS.ORGANIZATION.SUBSCRIPTION(organizationId),
			axiosConfiguration,
		);
	}

	async updateSubscription(
		organizationId: string,
		payload: UpdateSubscriptionPayload,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		const response = await super.patch<UpdateSubscriptionPayload>(
			CONFIG.ENDPOINTS.ORGANIZATION.SUBSCRIPTION(organizationId),
			payload,
			axiosConfiguration,
		);
		return response as SubscriptionAxiosResponse;
	}
}

export const billingApiService = new BillingApiService(apiClient);
