import type { APIError } from "@package/api-client";
import { useMutation } from "@package/query";
import { teamManagementApiService } from "../../services";
import type { TeamInvitation } from "../../types";

export function useAcceptTeamInvitationMutation() {
	return useMutation<
		TeamInvitation.AcceptAxiosResponse,
		APIError,
		TeamInvitation.AcceptPayload
	>((payload) => teamManagementApiService.acceptTeamInvitation(payload));
}
