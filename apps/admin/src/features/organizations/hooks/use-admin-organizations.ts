import { useQuery } from "@package/query";
import { ADMIN_QUERY_KEY } from "@/config/admin-api";
import { adminOrganizationsService } from "../services/admin-organizations.service";
import type { AdminOrganizationListQuery } from "../types";

export function useAdminOrganizationsQuery(
	params: AdminOrganizationListQuery.Params,
) {
	return useQuery<
		AdminOrganizationListQuery.Response,
		AdminOrganizationListQuery.ErrorResponse
	>(
		[
			...ADMIN_QUERY_KEY.ORGANIZATIONS.LIST,
			params.page,
			params.limit,
			params.search ?? "",
		],
		() => adminOrganizationsService.list(params),
		undefined,
		{ placeholderData: (previous) => previous },
	);
}
