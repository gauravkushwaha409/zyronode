import { useMutation } from "@package/query";
import { toast } from "@package/ui";
import { CONFIG } from "@/config";
import { channelApiService } from "../services/channel-api.service";
import type { ChannelApi } from "../types/channel.types";

/** Starts the import. `useChannelsQuery` follows its progress. */
export function useImportChatsMutation(organizationId: string) {
	return useMutation<
		ChannelApi.ImportResponse,
		ChannelApi.ErrorResponse,
		string
	>(
		(connectionId) => channelApiService.importChats(organizationId, connectionId),
		{
			invalidateKeys: [CONFIG.QUERY_KEY.CHANNELS.LIST(organizationId)],
			onError: (error) => {
				toast.error(error.response?.data?.error || "Could not start the import", {
					className: "bg-white-base!",
				});
			},
		},
	);
}
