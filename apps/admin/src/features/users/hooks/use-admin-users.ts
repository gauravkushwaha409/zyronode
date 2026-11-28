import { useQuery } from "@package/query";
import { ADMIN_QUERY_KEY } from "@/config/admin-api";
import { adminUsersService } from "../services/admin-users.service";
import type { AdminUserListQuery } from "../types";

export function useAdminUsersQuery(params: AdminUserListQuery.Params) {
	return useQuery<AdminUserListQuery.Response, AdminUserListQuery.ErrorResponse>(
		[
			...ADMIN_QUERY_KEY.USERS.LIST,
			params.page,
			params.limit,
			params.search ?? "",
		],
		() => adminUsersService.list(params),
		undefined,
		{ placeholderData: (previous) => previous },
	);
}
