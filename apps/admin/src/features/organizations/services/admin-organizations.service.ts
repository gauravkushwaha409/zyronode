import { BaseAPIService } from "@package/api-client";
import { ADMIN_ENDPOINTS } from "@/config/admin-api";
import { apiClient } from "@/lib/api-client";
import type {
	AdminOrganizationListQuery,
	AdminOrganizationSubscriptionQuery,
	UpdateOrganizationPlanMutation,
} from "../types";

class AdminOrganizationsService extends BaseAPIService {
	list(params: AdminOrganizationListQuery.Params) {
		return super.get<
			AdminOrganizationListQuery.Response["data"]["data"],
			AdminOrganizationListQuery.Response
		>(ADMIN_ENDPOINTS.ORGANIZATIONS.LIST, { params });
	}

	updatePlan(
		organizationId: string,
		payload: UpdateOrganizationPlanMutation.Payload,
	) {
		return super.patch<UpdateOrganizationPlanMutation.Payload>(
			ADMIN_ENDPOINTS.ORGANIZATIONS.UPDATE_PLAN(organizationId),
			payload,
		);
	}

	getSubscription(organizationId: string) {
		return super.get<
			AdminOrganizationSubscriptionQuery.Response["data"]["data"],
			AdminOrganizationSubscriptionQuery.Response
		>(ADMIN_ENDPOINTS.ORGANIZATIONS.SUBSCRIPTION(organizationId));
	}
}

export const adminOrganizationsService = new AdminOrganizationsService(
	apiClient,
);
