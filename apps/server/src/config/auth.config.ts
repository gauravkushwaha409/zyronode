import { registerAs } from "@nestjs/config";
import { normalizeSecret } from "./env.util";

const oauthApp = (prefix: string, provider: string) => ({
	clientId: process.env[`${prefix}_CLIENT_ID`] || undefined,
	clientSecret:
		normalizeSecret(process.env[`${prefix}_CLIENT_SECRET`]) || undefined,
	callbackUrl:
		process.env[`${prefix}_CALLBACK_URL`] ||
		`http://localhost:${process.env.SERVER_PORT ?? "8000"}/api/v1/auth/${provider}/callback`,
});

export const authConfig = registerAs("auth", () => ({
	jwtSecret: process.env.JWT_SECRET as string,
	social: {
		google: oauthApp("GOOGLE", "google"),
		// FACEBOOK_* without AUTH belongs to the Messenger channel.
		facebook: oauthApp("FACEBOOK_AUTH", "facebook"),
		github: oauthApp("GITHUB", "github"),
	},
}));
