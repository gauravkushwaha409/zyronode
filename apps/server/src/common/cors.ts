import { expandEnv, parseList } from "../config/env.util";

/**
 * Shared Socket.io CORS origins for every gateway. Evaluated inside
 * @WebSocketGateway() decorators at import time, before DI exists, so it reads
 * process.env directly. Ports come from the
 * environment (see .env.example); keep this as the single copy so the
 * namespaces cannot drift apart.
 */
export function getCorsOrigins(): string[] {
	const appPort = process.env.APP_PORT ?? "3000";
	const chatWidgetPort = process.env.CHAT_WIDGET_PORT ?? "4000";
	const origins = new Set<string>([
		`http://localhost:${appPort}`,
		`http://localhost:${chatWidgetPort}`,
	]);
	const viteAppUrl = expandEnv(process.env.VITE_APP_URL);
	if (viteAppUrl) {
		try {
			origins.add(new URL(viteAppUrl).origin);
		} catch {}
	}
	for (const origin of parseList(process.env.CORS_ORIGINS)) {
		origins.add(origin);
	}
	return [...origins];
}
