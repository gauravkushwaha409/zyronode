import { createApiClient } from "@package/api-client";
import { notifyPermissionDenied } from "@/features/auth/utils";

export const API_BASE_URL = __PROXY_ENABLED__
	? "/api/v1"
	: `${__SERVER_URL__}/api/v1`;

export const apiClient = createApiClient(API_BASE_URL);

apiClient.interceptors.request.use((config) => {
	const token = localStorage.getItem("token");
	if (token) {
		config.headers.Authorization = `Bearer ${token}`;
	}
	return config;
});

apiClient.interceptors.response.use(
	(response) => response,
	(error) => {
		// A permission-denied refusal: raise it so the auth query can refresh
		// and a feature (billing) can react to its own codes.
		if (error.response?.status === 403) {
			const code = (error.response.data as { error_code?: string } | undefined)
				?.error_code;
			if (typeof code === "string") notifyPermissionDenied(code);
		}
		return Promise.reject(error);
	},
);
