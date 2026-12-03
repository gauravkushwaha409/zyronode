/**
 * Helpers for raw env strings. Kept free of Nest so bootstrap code that runs
 * before DI (main.ts, app.module.ts, gateway decorators) can share them.
 */

/** Expand `${VAR}` / `$VAR` placeholders, e.g. VITE_APP_URL=http://localhost:${APP_PORT}. */
export function expandEnv(value: string | undefined): string | undefined {
	if (!value) return value;
	return value.replace(
		/\$\{([^}]+)\}|\$([A-Z0-9_]+)/g,
		(_, braced, bare) => process.env[braced ?? bare] ?? "",
	);
}

/**
 * Docker compose interpolates `$VAR` in env_file, so .env stores `$$` to mean
 * a literal `$`. Normalize so `pnpm dev` (dotenv) and docker read the same value.
 */
export function normalizeSecret(value: string | undefined): string | undefined {
	return value?.replace(/\$\$/g, "$");
}

/** Split a comma-separated list, trimming and dropping empty entries. */
export function parseList(value: string | undefined): string[] {
	if (!value) return [];
	return value
		.split(",")
		.map((item) => item.trim())
		.filter(Boolean);
}
