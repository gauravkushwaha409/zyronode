import { registerAs } from "@nestjs/config";
import { expandEnv } from "./env.util";

export const authConfig = registerAs("auth", () => ({
	// Required: validateEnv rejects boot without it.
	jwtSecret: process.env.JWT_SECRET as string,
	turnstileSecretKey: process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY,
	google: {
		clientId: process.env.GOOGLE_CLIENT_ID,
		clientSecret: process.env.GOOGLE_CLIENT_SECRET,
		callbackUrl:
			expandEnv(process.env.GOOGLE_CALLBACK_URL) ||
			`http://localhost:${process.env.SERVER_PORT ?? "8000"}/api/v1/auth/google/callback`,
	},
}));
