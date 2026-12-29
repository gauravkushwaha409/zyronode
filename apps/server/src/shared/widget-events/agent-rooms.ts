import { SseKey } from "../../infrastructure/sse/keys";

/**
 * Live-update rooms for agents, and the permission each one needs.
 *
 * To add a room: add a line here, then publish events to it with
 * `agentRoomKey`. The `sse/agent` stream picks it up on its own.
 */
export const AGENT_ROOMS = {
	inbox: "inbox.read",
	visitors: "visitors.read",
} as const satisfies Record<string, string>;

export type AgentRoom = keyof typeof AGENT_ROOMS;

/** Key of one room in one organization: what events are published to. */
export function agentRoomKey(organizationId: string, room: AgentRoom): string {
	return SseKey.agentRoom(organizationId, room);
}

/** Keys of every room in the organization that these permissions open. */
export function agentRoomKeys(
	organizationId: string,
	hasPermission: (permission: string) => boolean,
): string[] {
	return (Object.keys(AGENT_ROOMS) as AgentRoom[])
		.filter((room) => hasPermission(AGENT_ROOMS[room]))
		.map((room) => agentRoomKey(organizationId, room));
}
