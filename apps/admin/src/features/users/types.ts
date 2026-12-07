import type { APIError, ApiResponse } from "@package/api-client";

export namespace AdminUser {
	export interface PlatformRole {
		id: string;
		name: string;
		isSystem: boolean;
		scope: "PLATFORM";
	}

	export interface Row {
		id: string;
		email: string;
		firstName: string | null;
		lastName: string | null;
		profile: string | null;
		platformRole: PlatformRole | null;
		isEmailVerified: boolean;
		isOnboarded: boolean;
		createdAt: string;
		updatedAt: string;
		lastOrg: { id: string; name: string } | null;
		_count: { organizations: number };
	}
}

export namespace AdminUserListQuery {
	export interface Params {
		page: number;
		limit: number;
		search?: string;
	}

	export type Response = ApiResponse<AdminUser.Row[]>;
	export type ErrorResponse = APIError;
}
