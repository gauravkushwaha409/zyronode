import type {
	APIError,
	ApiResponse,
	ServerResponse,
} from "@package/api-client";

/** An account on another platform, such as a Facebook Page. */
export interface ChannelConnection {
	id: string;
	/** Same values as a conversation's channel. */
	channel: "messenger";
	externalId: string;
	name: string;
	createdAt: string;
	/** Copying the account's old chats into the inbox. */
	importStatus: "idle" | "running" | "failed";
}

export namespace ChannelApi {
	export type ListServerResponse = ServerResponse<ChannelConnection[]>;
	export type ListResponse = ApiResponse<ChannelConnection[]>;
	export type FacebookLoginResponse = ApiResponse<{ url: string }>;
	export type ImportResponse = ApiResponse<{ id: string }>;
	export type DisconnectResponse = ApiResponse<{ id: string }>;
	export type ErrorResponse = APIError<string>;
}
