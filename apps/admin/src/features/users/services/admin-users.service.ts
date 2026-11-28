import { BaseAPIService } from "@package/api-client";
import { ADMIN_ENDPOINTS } from "@/config/admin-api";
import { apiClient } from "@/lib/api-client";
import type { AdminUser, AdminUserListQuery } from "../types";

class AdminUsersService extends BaseAPIService {
	list(params: AdminUserListQuery.Params) {
		return super.get<AdminUser.Row[], AdminUserListQuery.Response>(
			ADMIN_ENDPOINTS.USERS.LIST,
			{ params },
		);
	}
}

export const adminUsersService = new AdminUsersService(apiClient);
