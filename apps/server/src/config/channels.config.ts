import { registerAs } from "@nestjs/config";
import { expandEnv, normalizeSecret } from "./env.util";

/** Other chat platforms that organizations can connect. */
export const channelsConfig = registerAs("channels", () => ({
	/** 32 bytes as hex. Encrypts the platforms' access tokens in the database. */
	encryptionKey: process.env.CHANNEL_ENCRYPTION_KEY || undefined,
	facebook: {
		appId: process.env.FACEBOOK_APP_ID || undefined,
		appSecret: normalizeSecret(process.env.FACEBOOK_APP_SECRET) || undefined,
		/** Facebook Login for Business: a saved list of permissions, used instead of a scope. */
		loginConfigId: process.env.FACEBOOK_LOGIN_CONFIG_ID || undefined,
		/** Any text. The same must be saved in the Meta dashboard. */
		webhookVerifyToken:
			normalizeSecret(process.env.FACEBOOK_WEBHOOK_VERIFY_TOKEN) || undefined,
		callbackUrl:
			expandEnv(process.env.FACEBOOK_CALLBACK_URL) ||
			`http://localhost:${process.env.SERVER_PORT ?? "8000"}/api/v1/channels/facebook/callback`,
	},
}));
