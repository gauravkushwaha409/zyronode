import { BaseAPIService } from "@package/api-client";
import { CONFIG } from "@/config";
import { apiClient } from "@/lib";
import type { ChannelApi } from "../types/channel.types";

class ChannelApiService extends BaseAPIService {
	list(organizationId: string) {
		return super.get<
			ChannelApi.ListServerResponse["data"],
			ChannelApi.ListResponse
		>(CONFIG.ENDPOINTS.CHANNELS.LIST(organizationId));
	}

	/** Returns the Facebook address where the user logs in and chooses Pages. */
	startFacebookLogin(
		organizationId: string,
	): Promise<ChannelApi.FacebookLoginResponse> {
		return super.post(CONFIG.ENDPOINTS.CHANNELS.FACEBOOK_LOGIN(organizationId));
	}

	importChats(
		organizationId: string,
		connectionId: string,
	): Promise<ChannelApi.ImportResponse> {
		return super.post(
			CONFIG.ENDPOINTS.CHANNELS.IMPORT(organizationId, connectionId),
		);
	}

	disconnect(
		organizationId: string,
		connectionId: string,
	): Promise<ChannelApi.DisconnectResponse> {
		return super.delete(
			CONFIG.ENDPOINTS.CHANNELS.DETAIL(organizationId, connectionId),
		);
	}
}

export const channelApiService = new ChannelApiService(apiClient);
