import type { APIError } from "@package/api-client";
import { useQuery } from "@package/query";
import { CONFIG } from "@/config";
import { teamManagementApiService } from "../../services";
import type { TeamInvitation } from "../../types";

export function useInvitationPreviewQuery(token: string) {
	return useQuery<TeamInvitation.PreviewAxiosResponse, APIError>(
		CONFIG.QUERY_KEY.TEAM_INVITATION.PREVIEW(token),
		() => teamManagementApiService.previewTeamInvitation(token),
		undefined,
		{ enabled: Boolean(token) },
	);
}
