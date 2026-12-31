import { plainToInstance } from "class-transformer";
import {
	IsIn,
	IsNotEmpty,
	IsPort,
	IsString,
	Matches,
	ValidateIf,
	validateSync,
} from "class-validator";

/**
 * Docker env_file turns `FOO=` into an empty string, so treat "" like an unset
 * variable: optional values are only checked when they hold something.
 */
const IsOptionalEnv = () =>
	ValidateIf((_, value) => value !== undefined && value !== "");

/**
 * Boot-time contract for the server environment. Only variables the server
 * cannot run without are required; everything else keeps its in-code default
 * (see the registerAs() namespaces in this folder) and is only checked when set.
 * Values stay strings: typed parsing belongs to the namespaces.
 */
class EnvironmentVariables {
	@IsString()
	@IsNotEmpty()
	DATABASE_URL!: string;

	@IsString()
	@IsNotEmpty()
	JWT_SECRET!: string;

	@IsOptionalEnv()
	@IsIn(["development", "production", "test"])
	NODE_ENV?: string;

	@IsOptionalEnv()
	@IsPort()
	SERVER_PORT?: string;

	@IsOptionalEnv()
	@IsString()
	STRIPE_SECRET_KEY?: string;

	@IsOptionalEnv()
	@IsString()
	STRIPE_WEBHOOK_SECRET?: string;

	@IsOptionalEnv()
	@IsPort()
	APP_PORT?: string;

	@IsOptionalEnv()
	@IsPort()
	ADMIN_PORT?: string;

	@IsOptionalEnv()
	@IsPort()
	CHAT_WIDGET_PORT?: string;

	@IsOptionalEnv()
	@IsPort()
	REDIS_PORT?: string;

	@IsOptionalEnv()
	@IsIn(["true", "false"])
	AI_ENABLED?: string;

	@IsOptionalEnv()
	@IsIn(["true", "false"])
	FCM_ENABLED?: string;

	@IsOptionalEnv()
	@Matches(/^[0-9a-f]{64}$/i, {
		message:
			"CHANNEL_ENCRYPTION_KEY must be 64 hex characters (openssl rand -hex 32)",
	})
	CHANNEL_ENCRYPTION_KEY?: string;
}

/** ConfigModule `validate` hook: throws (and stops bootstrap) on a bad env. */
export function validateEnv(config: Record<string, unknown>) {
	const env = plainToInstance(EnvironmentVariables, config);
	const errors = validateSync(env);
	if (errors.length > 0) {
		const details = errors
			.flatMap((error) => Object.values(error.constraints ?? {}))
			.join("\n  - ");
		throw new Error(`Invalid environment configuration:\n  - ${details}`);
	}
	// Return the input unchanged so process.env keeps its original values.
	return config;
}
