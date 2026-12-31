import { registerAs } from "@nestjs/config";
import { expandEnv, normalizeSecret } from "./env.util";

/** Reads `<PREFIX>_CLIENT_ID`, `<PREFIX>_CLIENT_SECRET` and `<PREFIX>_CALLBACK_URL`. */
const oauthApp = (prefix: string, provider: string) => ({
	clientId: process.env[`${prefix}_CLIENT_ID`] || undefined,
	clientSecret:
		normalizeSecret(process.env[`${prefix}_CLIENT_SECRET`]) || undefined,
	callbackUrl:
		expandEnv(process.env[`${prefix}_CALLBACK_URL`]) ||
		`http://localhost:${process.env.SERVER_PORT ?? "8000"}/api/v1/auth/${provider}/callback`,
});

export const authConfig = registerAs("auth", () => ({
	// Required: validateEnv rejects boot without it.
	jwtSecret: process.env.JWT_SECRET as string,
	/** A provider without a client id and secret is switched off. */
	social: {
		google: oauthApp("GOOGLE", "google"),
		// FACEBOOK_* without AUTH belongs to the Messenger channel.
		facebook: oauthApp("FACEBOOK_AUTH", "facebook"),
		github: oauthApp("GITHUB", "github"),
	},
}));
