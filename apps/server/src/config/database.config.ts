import { registerAs } from "@nestjs/config";

export const databaseConfig = registerAs("database", () => ({
	// Required: validateEnv rejects boot without it.
	url: process.env.DATABASE_URL as string,
}));
