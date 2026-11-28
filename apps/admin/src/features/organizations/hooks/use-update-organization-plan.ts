import { useMutation } from "@package/query";
import { ADMIN_QUERY_KEY } from "@/config/admin-api";
import { adminOrganizationsService } from "../services/admin-organizations.service";
import type { UpdateOrganizationPlanMutation } from "../types";

export function useUpdateOrganizationPlanMutation(organizationId: string) {
	return useMutation<
		UpdateOrganizationPlanMutation.Response,
		UpdateOrganizationPlanMutation.ErrorResponse,
		UpdateOrganizationPlanMutation.Payload
	>((payload) => adminOrganizationsService.updatePlan(organizationId, payload), {
		invalidateKeys: [ADMIN_QUERY_KEY.ORGANIZATIONS.LIST],
	});
}
