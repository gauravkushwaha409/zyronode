import type { APIError } from "@package/api-client";
import { useQuery } from "@package/query";
import { CONFIG } from "@/config";
import { authApiService } from "../../services";
import type { SocialProvidersResponse } from "../../types/social-login.types";

export function useSocialProvidersQuery() {
	return useQuery<SocialProvidersResponse, APIError>(
		CONFIG.QUERY_KEY.AUTH.SOCIAL_PROVIDERS,
		() => authApiService.socialProviders(),
	);
}
