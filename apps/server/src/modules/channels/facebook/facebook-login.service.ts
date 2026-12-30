import { randomBytes } from "node:crypto";
import {
	Injectable,
	Logger,
	ServiceUnavailableException,
} from "@nestjs/common";
import { OrganizationAccessService } from "../../../common/organization-access/organization-access.service";
import { EncryptionService } from "../../../infrastructure/encryption/encryption.service";
import { RedisKey } from "../../../infrastructure/redis/redis.keys";
import { RedisService } from "../../../infrastructure/redis/redis.service";
import { ChannelsService } from "../channels.service";
import { FacebookGraphClient } from "./facebook-graph.client";
import { MessengerImportService } from "./messenger-import.service";

const STATE_TTL_SECONDS = 30 * 60;

/** Without these the Page cannot receive or answer messages. */
const REQUIRED_PERMISSIONS = ["pages_messaging", "pages_manage_metadata"];

/** The permissions that Meta lists for the Messenger Platform. */
const LOGIN_PERMISSIONS = [
	...REQUIRED_PERMISSIONS,
	"pages_show_list",
	"pages_read_engagement",
	"business_management",
];

export const CONNECT_PERMISSION = "settings.organization.write";

/** Shown by the Plugins page of the agent app. */
export type FacebookLoginResult =
	| "connected"
	| "cancelled"
	| "permission_missing"
	| "no_pages"
	| "page_taken"
	| "failed";

interface LoginState {
	userId: string;
	organizationId: string;
}

@Injectable()
export class FacebookLoginService {
	private readonly logger = new Logger(FacebookLoginService.name);

	constructor(
		private readonly graph: FacebookGraphClient,
		private readonly redis: RedisService,
		private readonly channels: ChannelsService,
		private readonly encryption: EncryptionService,
		private readonly messengerImport: MessengerImportService,
		private readonly organizationAccessService: OrganizationAccessService,
	) {}

	async start(login: LoginState): Promise<{ url: string }> {
		if (!this.graph.isConfigured || !this.encryption.isConfigured) {
			throw new ServiceUnavailableException({
				message: "Facebook is not set up on this server",
				error_code: "FACEBOOK_NOT_CONFIGURED",
			});
		}
		const state = randomBytes(32).toString("hex");
		await this.redis.set(
			RedisKey.facebookLogin(state),
			JSON.stringify(login),
			STATE_TTL_SECONDS,
		);
		return { url: this.graph.loginUrl(state, LOGIN_PERMISSIONS) };
	}

	/**
	 * Finishes the login that `start` began. Returns null if this user did not
	 * start it. Otherwise someone could send their own login link to another
	 * person and receive that person's Pages.
	 */
	async finish(
		userId: string,
		state: string,
		code: string | undefined,
	): Promise<{ organizationId: string; result: FacebookLoginResult } | null> {
		const key = RedisKey.facebookLogin(state);
		const saved = await this.redis.get(key);
		if (!saved) return null;
		const login = JSON.parse(saved) as LoginState;
		if (login.userId !== userId) return null;
		await this.redis.del(key);

		const { organizationId } = login;
		if (!code) return { organizationId, result: "cancelled" };
		try {
			return { organizationId, result: await this.connectPages(login, code) };
		} catch (error) {
			this.logger.error(`Facebook login failed: ${(error as Error).message}`);
			return { organizationId, result: "failed" };
		}
	}

	private async connectPages(
		{ userId, organizationId }: LoginState,
		code: string,
	): Promise<FacebookLoginResult> {
		// The role may have changed while the user was on Facebook.
		const membership = await this.organizationAccessService.getMembership(
			userId,
			organizationId,
		);
		if (!membership.hasPermission(CONNECT_PERMISSION)) return "failed";

		const userToken = await this.graph.userToken(code);
		const granted = await this.graph.grantedPermissions(userToken);
		if (REQUIRED_PERMISSIONS.some((permission) => !granted.has(permission))) {
			return "permission_missing";
		}

		const pages = await this.graph.pages(userToken);
		if (pages.length === 0) return "no_pages";

		let allConnected = true;
		for (const page of pages) {
			const connectionId = await this.channels.connect(organizationId, {
				channel: "messenger",
				externalId: page.id,
				name: page.name,
				accessToken: page.access_token,
			});
			if (connectionId) await this.messengerImport.start(connectionId);
			else allConnected = false;
		}
		return allConnected ? "connected" : "page_taken";
	}
}
