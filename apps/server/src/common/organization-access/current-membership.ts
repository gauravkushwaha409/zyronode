import type { ExecutionContext } from "@nestjs/common";
import type { Membership } from "./organization-access.service";

/**
 * The checked membership of each HTTP request or WebSocket message. Kept
 * outside the message itself, because the client controls what is in it.
 */
const memberships = new WeakMap<object, Membership>();

/** One socket sends many messages, so the key is the message, not the socket. */
function keyOf(context: ExecutionContext): object {
	return context.getType() === "ws"
		? context.switchToWs().getData()
		: context.switchToHttp().getRequest();
}

export function setCurrentMembership(
	context: ExecutionContext,
	membership: Membership,
): void {
	memberships.set(keyOf(context), membership);
}

export function getCurrentMembership(
	context: ExecutionContext,
): Membership | undefined {
	return memberships.get(keyOf(context));
}
