import { registerAs } from "@nestjs/config";
import { expandEnv } from "./env.util";

export const appConfig = registerAs("app", () => ({
	isProduction: process.env.NODE_ENV === "production",
	/** Agent dashboard origin, used for OAuth redirects and email links. */
	appUrl:
		expandEnv(process.env.VITE_APP_URL) ||
		`http://localhost:${process.env.APP_PORT ?? "3000"}`,
}));
