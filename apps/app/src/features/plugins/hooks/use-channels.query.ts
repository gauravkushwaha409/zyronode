import { useQuery } from "@package/query";
import { CONFIG } from "@/config";
import { channelApiService } from "../services/channel-api.service";
import type { ChannelApi } from "../types/channel.types";

const IMPORT_POLL_MS = 2000;

export function useChannelsQuery(organizationId: string) {
	return useQuery<ChannelApi.ListResponse, ChannelApi.ErrorResponse>(
		CONFIG.QUERY_KEY.CHANNELS.LIST(organizationId),
		() => channelApiService.list(organizationId),
		undefined,
		// The list changes on Facebook's side of the login, so never trust the cache.
		{
			staleTime: 0,
			refetchOnMount: "always",
			refetchInterval: ({ state }) =>
				state.data?.data.data.some(({ importStatus }) => importStatus === "running")
					? IMPORT_POLL_MS
					: false,
		},
	);
}
