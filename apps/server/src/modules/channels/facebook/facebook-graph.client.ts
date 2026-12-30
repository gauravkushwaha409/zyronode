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
		let after: string | undefined;
		do {
			const result = await this.get<{
				data: FacebookPage[];
				paging?: { next?: string; cursors?: { after?: string } };
			}>("me/accounts", {
				...this.signed(userToken),
				fields: "id,name,access_token",
				...(after ? { after } : {}),
			});
			pages.push(...result.data);
			after = result.paging?.next ? result.paging.cursors?.after : undefined;
		} while (after);
		return pages;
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

	private async get<T>(path: string, query: Record<string, string>): Promise<T> {
		const response = await fetch(
			`https://graph.facebook.com/${GRAPH_VERSION}/${path}?${new URLSearchParams(query)}`,
			{ signal: AbortSignal.timeout(TIMEOUT_MS) },
		);
		const body = await response.json().catch(() => null);
		if (!response.ok || !body) {
			throw new Error(
				`Facebook ${path} failed with ${response.status}: ${body?.error?.message ?? "no details"}`,
			);
		}
		return body as T;
	}
}
