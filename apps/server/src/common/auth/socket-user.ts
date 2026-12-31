import type { Socket } from "socket.io";
import type { UserSessionService } from "@/infrastructure/jwt/user-session.service";
import { tokenFromHandshake } from "./socket-token";

export interface SocketUser {
	id?: string;
	type: "AGENT" | "VISITOR";
}

/**
 * Shared socket classification for the agent namespaces. A current login
 * means an agent; anything else connects as a (limited) visitor. Per-handler
 * AGENT gates still apply - this only stamps identity onto client.data.
 *
 * The login cookie counts only when the client says it is the agent app
 * (`auth: { type: "AGENT" }`). The browser also sends it from a chat widget
 * on the same site, and a visitor there must stay a visitor.
 */
export async function resolveSocketUser(
	userSession: UserSessionService,
	client: Socket,
): Promise<SocketUser> {
	const { auth, headers } = client.handshake;
	const isAgentApp = auth?.type === "AGENT";
	const token =
		isAgentApp || auth?.token || headers?.authorization
			? tokenFromHandshake(client)
			: null;
	if (!token) return { type: "VISITOR" };
	const id = await userSession.verify(token);
	return id ? { id, type: "AGENT" } : { type: "VISITOR" };
}
