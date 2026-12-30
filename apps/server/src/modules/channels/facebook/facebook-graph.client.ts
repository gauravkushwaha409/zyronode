import { createHmac } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import { channelsConfig } from "../../../config";

const GRAPH_VERSION = "v27.0";
const TIMEOUT_MS = 10_000;

export interface FacebookPage {
	id: string;
	name: string;
	access_token: string;
}

export interface FacebookMessage {
	id: string;
	/** Such as 2026-12-30T10:00:00+0000. */
	created_time: string;
	from?: { id: string };
	message?: string;
	attachments?: {
		data: {
			name?: string;
			image_data?: { render_as_sticker?: boolean };
			video_data?: object;
		}[];
	};
}

export interface FacebookChat {
	id: string;
	participants?: { data: { id: string; name?: string }[] };
	/** Newest first. */
	messages?: { data: FacebookMessage[] };
}

/** Facebook refused the call. The codes say why. */
export class FacebookApiError extends Error {
	constructor(
		message: string,
		readonly code: number,
		readonly subcode?: number,
	) {
		super(message);
	}
}

/** Calls to Meta's Graph API. Errors never contain tokens or request URLs. */
@Injectable()
export class FacebookGraphClient {
	constructor(
		@Inject(channelsConfig.KEY)
		private readonly channels: ConfigType<typeof channelsConfig>,
	) {}

	get isConfigured(): boolean {
		const { appId, appSecret } = this.channels.facebook;
		return !!appId && !!appSecret;
	}

	/** The page where the user logs in and chooses their Facebook Pages. */
	loginUrl(state: string, scope: readonly string[]): string {
		const { appId, callbackUrl, loginConfigId } = this.channels.facebook;
		const query = new URLSearchParams({
			client_id: appId ?? "",
			redirect_uri: callbackUrl,
			state,
			response_type: "code",
			...(loginConfigId
				? { config_id: loginConfigId }
				: {
						scope: scope.join(","),
						// Ask again for permissions that the user refused before.
						auth_type: "rerequest",
					}),
		});
		return `https://www.facebook.com/${GRAPH_VERSION}/dialog/oauth?${query}`;
	}

	/** A user token of about 60 days. Page tokens made from it do not expire. */
	async userToken(code: string): Promise<string> {
		const { appId = "", appSecret = "", callbackUrl } = this.channels.facebook;
		const app = { client_id: appId, client_secret: appSecret };
		const shortLived = await this.get<{ access_token: string }>(
			"oauth/access_token",
			{ ...app, redirect_uri: callbackUrl, code },
		);
		const longLived = await this.get<{ access_token: string }>(
			"oauth/access_token",
			{
				...app,
				grant_type: "fb_exchange_token",
				fb_exchange_token: shortLived.access_token,
			},
		);
		return longLived.access_token;
	}

	async grantedPermissions(userToken: string): Promise<Set<string>> {
		const { data } = await this.get<{
			data: { permission: string; status: string }[];
		}>("me/permissions", this.signed(userToken));
		return new Set(
			data.filter((p) => p.status === "granted").map((p) => p.permission),
		);
	}

	/** The Pages that the user chose in the login. */
	async pages(userToken: string): Promise<FacebookPage[]> {
		const pages: FacebookPage[] = [];
		const all = this.list<FacebookPage>("me/accounts", {
			...this.signed(userToken),
			fields: "id,name,access_token",
		});
		for await (const page of all) pages.push(page);
		return pages;
	}

	/**
	 * The Messenger chats of a Page. Facebook gives the text of only the 20
	 * newest messages of a chat.
	 */
	chats(pageId: string, pageToken: string): AsyncGenerator<FacebookChat> {
		return this.list<FacebookChat>(`${pageId}/conversations`, {
			...this.signed(pageToken),
			platform: "messenger",
			fields:
				"id,participants,messages.limit(20){id,created_time,from,message,attachments}",
			limit: "10",
		});
	}

	/** Facebook has no simpler way that works without another permission. */
	async customerName(
		pageId: string,
		pageToken: string,
		customerId: string,
	): Promise<string | undefined> {
		const { data } = await this.get<{ data: FacebookChat[] }>(
			`${pageId}/conversations`,
			{
				...this.signed(pageToken),
				platform: "messenger",
				user_id: customerId,
				fields: "participants",
			},
		);
		return data[0]?.participants?.data.find(({ id }) => id === customerId)?.name;
	}

	/** Facebook sends these events of the Page to our webhook from now on. */
	async subscribe(
		pageId: string,
		pageToken: string,
		fields: readonly string[],
	): Promise<void> {
		await this.request("POST", `${pageId}/subscribed_apps`, {
			...this.signed(pageToken),
			subscribed_fields: fields.join(","),
		});
	}

	async unsubscribe(pageId: string, pageToken: string): Promise<void> {
		await this.request(
			"DELETE",
			`${pageId}/subscribed_apps`,
			this.signed(pageToken),
		);
	}

	/** Sends text to a customer and returns Facebook's id of the message. */
	async sendMessage(message: {
		pageId: string;
		pageToken: string;
		customerId: string;
		text: string;
		replyToMessageId?: string;
	}): Promise<string> {
		const { pageId, pageToken, customerId, text, replyToMessageId } = message;
		const { message_id } = await this.request<{ message_id: string }>(
			"POST",
			`${pageId}/messages`,
			this.signed(pageToken),
			{
				recipient: { id: customerId },
				messaging_type: "RESPONSE",
				message: { text },
				...(replyToMessageId ? { reply_to: { mid: replyToMessageId } } : {}),
			},
		);
		return message_id;
	}

	/** Every item of a list that Facebook returns in parts. */
	private async *list<T>(
		path: string,
		query: Record<string, string>,
	): AsyncGenerator<T> {
		let after: string | undefined;
		do {
			const result = await this.get<{
				data: T[];
				paging?: { next?: string; cursors?: { after?: string } };
			}>(path, { ...query, ...(after ? { after } : {}) });
			yield* result.data;
			after = result.paging?.next ? result.paging.cursors?.after : undefined;
		} while (after);
	}

	/** Proves to Meta that the call comes from this server. */
	private signed(token: string) {
		return {
			access_token: token,
			appsecret_proof: createHmac("sha256", this.channels.facebook.appSecret ?? "")
				.update(token)
				.digest("hex"),
		};
	}

	private get<T>(path: string, query: Record<string, string>): Promise<T> {
		return this.request<T>("GET", path, query);
	}

	private async request<T>(
		method: "GET" | "POST" | "DELETE",
		path: string,
		query: Record<string, string>,
		payload?: object,
	): Promise<T> {
		const response = await fetch(
			`https://graph.facebook.com/${GRAPH_VERSION}/${path}?${new URLSearchParams(query)}`,
			{
				method,
				signal: AbortSignal.timeout(TIMEOUT_MS),
				...(payload && {
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify(payload),
				}),
			},
		);
		const body = await response.json().catch(() => null);
		if (!response.ok || !body) {
			const { code, error_subcode, message = "no details" } = body?.error ?? {};
			const reason = `Facebook ${path} failed with ${response.status}: ${message}`;
			if (!code) throw new Error(reason);
			throw new FacebookApiError(
				`${reason} (${code}/${error_subcode ?? "-"})`,
				code,
				error_subcode,
			);
		}
		return body as T;
	}
}
