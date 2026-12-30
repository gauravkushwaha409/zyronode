import { useMutation } from "@package/query";
import { toast } from "@package/ui";
import { CONFIG } from "@/config";
import { channelApiService } from "../services/channel-api.service";
import type { ChannelApi } from "../types/channel.types";

export function useDisconnectChannelMutation(organizationId: string) {
	return useMutation<
		ChannelApi.DisconnectResponse,
		ChannelApi.ErrorResponse,
		string
	>(
		(connectionId) => channelApiService.disconnect(organizationId, connectionId),
		{
			invalidateKeys: [CONFIG.QUERY_KEY.CHANNELS.LIST(organizationId)],
			onSuccess: () => {
				toast.success("Page disconnected");
			},
			onError: (error) => {
				toast.error(error.response?.data?.error || "Failed to disconnect", {
					className: "bg-white-base!",
				});
			},
		},
	);
}
