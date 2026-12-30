import { JwtService } from "@nestjs/jwt";
import type { Socket } from "socket.io";
import { tokenFromHandshake } from "./socket-token";

export interface SocketUser {
	id?: string;
	type: "AGENT" | "VISITOR";
}

/**
 * Shared socket classification for the agent namespaces. A valid JWT means
 * an agent; anything else connects as a (limited) visitor. Per-handler
 * AGENT gates still apply - this only stamps identity onto client.data.
 *
 * The login cookie counts only when the client says it is the agent app
 * (`auth: { type: "AGENT" }`). The browser also sends it from a chat widget
 * on the same site, and a visitor there must stay a visitor.
 */
export async function resolveSocketUser(
	jwtService: JwtService,
	client: Socket,
): Promise<SocketUser> {
	const { auth, headers } = client.handshake;
	const isAgentApp = auth?.type === "AGENT";
	const token =
		isAgentApp || auth?.token || headers?.authorization
			? tokenFromHandshake(client)
			: null;
	if (!token) return { type: "VISITOR" };
	try {
		const payload = await jwtService.verifyAsync<{ id?: string; scope?: string }>(
			token,
		);
		// Scoped tokens (admin, visitor calls) are not portal logins. See JwtStrategy.
		if (!payload.id || payload.scope) return { type: "VISITOR" };
		return { id: payload.id, type: "AGENT" };
	} catch {
		return { type: "VISITOR" };
	}
}
