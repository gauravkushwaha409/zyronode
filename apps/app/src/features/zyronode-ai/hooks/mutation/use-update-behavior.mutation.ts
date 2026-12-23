import { useMutation } from "@package/query";
import { toast } from "@package/ui";
import { CONFIG } from "@/config";
import { aiBehaviorApiService } from "../../services";
import type { AiBehaviorApi } from "../../types";

export function useUpdateBehaviorMutation(organizationId: string) {
	return useMutation<
		AiBehaviorApi.AxiosResponseType,
		AiBehaviorApi.ErrorResponseType,
		Omit<AiBehaviorApi.UpdatePayload, "organizationId">
	>((payload) => aiBehaviorApiService.updateBehavior(payload), {
		invalidateKeys: [CONFIG.QUERY_KEY.AI_BEHAVIOR.BEHAVIOR(organizationId)],
		onSuccess: () => {
			toast.success("Changes saved");
		},
		onError: (error) => {
			toast.error(error.response?.data?.error || "Failed to save changes");
		},
	});
}
