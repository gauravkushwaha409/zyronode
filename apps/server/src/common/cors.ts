/**
 * Shared Socket.io CORS origins for every gateway. Evaluated inside
 * @WebSocketGateway() decorators at import time, before DI exists.
 * Keep in sync with getCorsOrigins() in main.ts (HTTP CORS).
 */
export function getCorsOrigins(): string[] {
	return [
		"http://localhost:3000",
		"http://localhost:5000",
		"http://localhost:4000",
		"http://localhost:4100",
		"https://delete-taekwondo-handler.ngrok-free.dev",
	];
}
