import { registerAs } from "@nestjs/config";
import { expandEnv, normalizeSecret } from "./env.util";

/** Other chat platforms that organizations can connect. */
export const channelsConfig = registerAs("channels", () => ({
	/** 32 bytes as hex. Encrypts the platforms' access tokens in the database. */
	encryptionKey: process.env.CHANNEL_ENCRYPTION_KEY || undefined,
	facebook: {
		appId: process.env.FACEBOOK_APP_ID || undefined,
		appSecret: normalizeSecret(process.env.FACEBOOK_APP_SECRET) || undefined,
		callbackUrl:
			expandEnv(process.env.FACEBOOK_CALLBACK_URL) ||
			`http://localhost:${process.env.SERVER_PORT ?? "8000"}/api/v1/channels/facebook/callback`,
	},
}));
