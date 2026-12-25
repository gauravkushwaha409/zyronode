import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../../infrastructure/prisma/prisma.service";
import { RedisKey } from "../../infrastructure/redis/redis.keys";
import { RedisService } from "../../infrastructure/redis/redis.service";
import { SseKey } from "../../infrastructure/sse/keys";
import { SseService } from "../../infrastructure/sse/sse.service";
import { WebsocketService } from "../../infrastructure/websocket/websocket.service";
import { PushNotifierService } from "../notifications/push-notifier.service";
import { type AgentRoom, agentRoomKey } from "./agent-rooms";
import {
	conversationListInclude,
	toConversationListItem,
} from "./conversation-list-item.mapper";
import {
	SSE_TO_WS_EVENT_MAP,
	WIDGET_SSE_EVENTS,
	type WidgetSseEvent,
} from "./widget-event.types";

/**
 * Centralized, scalable publisher for every visitor/widget server → client event.
 */
@Injectable()
export class WidgetEventsPublisher {
	private readonly logger = new Logger(WidgetEventsPublisher.name);

	constructor(
		private readonly websocketService: WebsocketService,
		private readonly sse: SseService,
		private readonly prisma: PrismaService,
		private readonly redis: RedisService,
		private readonly pushNotifier: PushNotifierService,
	) {}

	private async getOnlineVisitorIds(
		organizationId: string | null,
	): Promise<Set<string>> {
		if (!organizationId) return new Set();
		const ids = await this.redis.zRangeByScore(
			RedisKey.visitorPresence(organizationId),
			Date.now() - 60_000,
		);
		return new Set(ids);
	}

	/* ───────────────────────── key helpers — centralized in infrastructure/sse/keys.ts ───────────────────────── */

	/** Agents of the organization who can read the inbox. */
	private inboxKeys(organizationId: string): string[] {
		return [agentRoomKey(organizationId, "inbox")];
	}

	private conversationKeys(conversationId: string): string[] {
		return [SseKey.conversation(conversationId)];
	}

	private visitorKeys(visitorId: string): string[] {
		return [SseKey.visitor(visitorId)];
	}

	/** Everyone who follows a message: agents, and the visitor's one stream. */
	private widgetKeys(
		scope: { organizationId: string | null; visitorId: string | null },
		conversationId: string,
	): string[] {
		return [
			...(scope.organizationId ? this.inboxKeys(scope.organizationId) : []),
			...(scope.visitorId ? this.visitorKeys(scope.visitorId) : []),
			...this.conversationKeys(conversationId),
		];
	}

	/** Agents of the organization who can see visitors. */
	private visitorsKeys(organizationId: string): string[] {
		return [agentRoomKey(organizationId, "visitors")];
	}

	private visitorScopeKeys(organizationId: string, visitorId: string): string[] {
		return [...this.visitorsKeys(organizationId), SseKey.visitor(visitorId)];
	}

	/* ──────────────────────── transport core ──────────────────────── */

	/** Emit to WS rooms (org +/or conversation). Fire-and-forget, never throws. */
	private emitWs(params: {
		conversationId?: string;
		organizationId?: string | null;
		wsEvent: string;
		data: Record<string, unknown>;
	}): void {
		try {
			if (params.conversationId) {
				this.websocketService.emitToConversation(
					params.conversationId,
					params.wsEvent,
					params.data,
				);
			}
			if (params.organizationId) {
				this.websocketService.emitToOrg(
					params.organizationId,
					params.wsEvent,
					params.data,
				);
			}
		} catch (err) {
			this.logger.warn(
				`WS emit failed ${params.wsEvent}: ${(err as Error).message}`,
			);
		}
	}

	/** Publish to SSE (Redis fanout). Awaited by callers that need delivery guarantee. */
	private async emitSse(
		keys: string[],
		sseEvent: string,
		data: unknown,
	): Promise<void> {
		try {
			await this.sse.publish(keys, sseEvent, data);
		} catch (err) {
			this.logger.warn(
				`SSE publish failed ${sseEvent}: ${(err as Error).message}`,
			);
		}
	}

	/**
	 * Generic dual emit: resolves WS name via SSE_TO_WS_EVENT_MAP, emits to WS
	 * (org + conversation) and SSE (agent room + conversation). Prefer typed methods below
	 * for discoverability; this is the escape hatch for new events.
	 */
	async emit(
		sseEvent: WidgetSseEvent,
		data: unknown,
		scope: {
			organizationId?: string | null;
			/** Which agents of the organization receive the SSE event. */
			room: AgentRoom;
			conversationId?: string;
		},
	): Promise<void> {
		const wsEvent = SSE_TO_WS_EVENT_MAP[sseEvent] ?? sseEvent;
		const keys: string[] = [];
		if (scope.organizationId)
			keys.push(agentRoomKey(scope.organizationId, scope.room));
		if (scope.conversationId)
			keys.push(...this.conversationKeys(scope.conversationId));

		this.emitWs({
			conversationId: scope.conversationId,
			organizationId: scope.organizationId ?? null,
			wsEvent,
			data: data as Record<string, unknown>,
		});
		await this.emitSse(keys.length ? keys : ["__no_key__"], sseEvent, data);
	}

	/** Organization and visitor of a conversation. Centralizes the Prisma lookup that was duplicated in 3 controllers. */
	private async resolveScope(
		conversationId: string,
	): Promise<{ organizationId: string | null; visitorId: string | null }> {
		try {
			const conversation = await this.prisma.conversation.findFirst({
				where: { id: conversationId, deletedAt: null },
				select: { organizationId: true, visitorId: true },
			});
			return conversation ?? { organizationId: null, visitorId: null };
		} catch {
			return { organizationId: null, visitorId: null };
		}
	}

	/* ───────────────────── typed domain methods ───────────────────── */

	/** Message created (visitor or agent) — dual broadcast to both scopes so agent inbox + widget get it. */
	async messageCreated(params: {
		conversationId: string;
		message: unknown;
		organizationId?: string | null;
	}): Promise<void> {
		const scope = await this.resolveScope(params.conversationId);
		const orgId =
			params.organizationId !== undefined
				? params.organizationId
				: scope.organizationId;
		const data = {
			conversation: { id: params.conversationId },
			message: params.message,
		};
		const keys = this.widgetKeys(
			{ organizationId: orgId, visitorId: scope.visitorId },
			params.conversationId,
		);
		this.emitWs({
			conversationId: params.conversationId,
			organizationId: orgId,
			wsEvent: SSE_TO_WS_EVENT_MAP[WIDGET_SSE_EVENTS.MESSAGE_CREATED],
			data: data as Record<string, unknown>,
		});
		await this.emitSse(keys, WIDGET_SSE_EVENTS.MESSAGE_CREATED, data);

		// Conversation list items need the new last message + senderType. Emit a
		// conversation.updated alongside message.created so the list can patch
		// itself without refetching.
		const [conversation, onlineIds] = await Promise.all([
			this.prisma.conversation.findFirst({
				where: { id: params.conversationId, deletedAt: null },
				include: conversationListInclude,
			}),
			this.getOnlineVisitorIds(orgId),
		]);

		if (conversation) {
			const conversationItem = toConversationListItem(conversation, onlineIds);
			this.emitWs({
				conversationId: params.conversationId,
				organizationId: orgId,
				wsEvent: SSE_TO_WS_EVENT_MAP[WIDGET_SSE_EVENTS.CONVERSATION_UPDATED],
				data: conversationItem as unknown as Record<string, unknown>,
			});
			await this.emitSse(
				keys,
				WIDGET_SSE_EVENTS.CONVERSATION_UPDATED,
				conversationItem,
			);
		}

		// Browser push is best-effort and must never block realtime delivery.
		void this.pushNotifier.onMessageCreated({
			conversationId: params.conversationId,
			organizationId: orgId,
			message: params.message as {
				id?: string;
				content?: string;
				senderType?: string;
				messageType?: string;
			},
		});
	}

	/** Message edited (agent). Dual broadcast — mirrors messageCreated. */
	async messageUpdated(params: {
		conversationId: string;
		message: unknown;
		organizationId?: string | null;
	}): Promise<void> {
		const scope = await this.resolveScope(params.conversationId);
		const orgId =
			params.organizationId !== undefined
				? params.organizationId
				: scope.organizationId;
		const data = {
			conversation: { id: params.conversationId },
			message: params.message,
		};
		const keys = this.widgetKeys(
			{ organizationId: orgId, visitorId: scope.visitorId },
			params.conversationId,
		);
		this.emitWs({
			conversationId: params.conversationId,
			organizationId: orgId,
			wsEvent: SSE_TO_WS_EVENT_MAP[WIDGET_SSE_EVENTS.MESSAGE_UPDATED],
			data: data as Record<string, unknown>,
		});
		await this.emitSse(keys, WIDGET_SSE_EVENTS.MESSAGE_UPDATED, data);
	}

	/** Message soft-deleted (agent). Dual broadcast — mirrors messageCreated. */
	async messageDeleted(params: {
		conversationId: string;
		messageId: string;
		organizationId?: string | null;
	}): Promise<void> {
		const scope = await this.resolveScope(params.conversationId);
		const orgId =
			params.organizationId !== undefined
				? params.organizationId
				: scope.organizationId;
		const data = {
			conversation: { id: params.conversationId },
			messageId: params.messageId,
		};
		const keys = this.widgetKeys(
			{ organizationId: orgId, visitorId: scope.visitorId },
			params.conversationId,
		);
		this.emitWs({
			conversationId: params.conversationId,
			organizationId: orgId,
			wsEvent: SSE_TO_WS_EVENT_MAP[WIDGET_SSE_EVENTS.MESSAGE_DELETED],
			data: data as Record<string, unknown>,
		});
		await this.emitSse(keys, WIDGET_SSE_EVENTS.MESSAGE_DELETED, data);
	}

	async visitorConnected(
		organizationId: string,
		payload: { visitorId: string; externalId: string | null },
	): Promise<void> {
		const data = { ...payload, isOnline: true as const };
		const keys = this.visitorScopeKeys(organizationId, payload.visitorId);
		// visitor presence is SSE-only today (WS heartbeat is client->server), but also mirror to WS for symmetry
		this.emitWs({
			organizationId,
			wsEvent: SSE_TO_WS_EVENT_MAP[WIDGET_SSE_EVENTS.VISITOR_CONNECTED],
			data: data as unknown as Record<string, unknown>,
		});
		await this.emitSse(keys, WIDGET_SSE_EVENTS.VISITOR_CONNECTED, data);
		// If visitor has conversation(s), notify the inbox room
		// so conversation list can flip `visitor.isOnline` without refetch.
		await this.emitConversationPresenceForVisitor(
			organizationId,
			payload.visitorId,
			true,
		);
	}

	async visitorDisconnected(
		organizationId: string,
		payload: { visitorId: string; externalId: string | null },
	): Promise<void> {
		const data = { ...payload, isOnline: false as const };
		const keys = this.visitorScopeKeys(organizationId, payload.visitorId);
		this.emitWs({
			organizationId,
			wsEvent: SSE_TO_WS_EVENT_MAP[WIDGET_SSE_EVENTS.VISITOR_DISCONNECTED],
			data: data as unknown as Record<string, unknown>,
		});
		await this.emitSse(keys, WIDGET_SSE_EVENTS.VISITOR_DISCONNECTED, data);
		await this.emitConversationPresenceForVisitor(
			organizationId,
			payload.visitorId,
			false,
		);
	}

	/**
	 * Check if visitor has any active conversation and emit to the inbox room
	 * so conversation list can flip `visitor.isOnline` without refetch.
	 */
	private async emitConversationPresenceForVisitor(
		organizationId: string,
		visitorId: string,
		isOnline: boolean,
	): Promise<void> {
		try {
			const conversations = await this.prisma.conversation.findMany({
				where: { organizationId, visitorId, deletedAt: null },
				select: { id: true },
			});
			if (conversations.length === 0) return;

			for (const conv of conversations) {
				const data = {
					conversationId: conv.id,
					visitorId,
					isOnline,
				};
				await this.emitSse(
					this.inboxKeys(organizationId),
					WIDGET_SSE_EVENTS.CONVERSATION_PRESENCE,
					data,
				);
			}
		} catch (err) {
			this.logger.warn(
				`Failed to emit conversation presence for visitor ${visitorId}: ${(err as Error).message}`,
			);
		}
	}

	async visitorCreated(organizationId: string, visitor: unknown): Promise<void> {
		const data = { visitor };
		const visitorId = (visitor as { id?: string })?.id;
		const keys = visitorId
			? this.visitorScopeKeys(organizationId, visitorId)
			: this.visitorsKeys(organizationId);
		this.emitWs({
			organizationId,
			wsEvent: SSE_TO_WS_EVENT_MAP[WIDGET_SSE_EVENTS.VISITOR_CREATED],
			data: data as Record<string, unknown>,
		});
		await this.emitSse(keys, WIDGET_SSE_EVENTS.VISITOR_CREATED, data);
	}

	async visitorUpdated(organizationId: string, visitor: unknown): Promise<void> {
		const data = { visitor };
		const visitorId = (visitor as { id?: string })?.id;
		const keys = visitorId
			? this.visitorScopeKeys(organizationId, visitorId)
			: this.visitorsKeys(organizationId);
		this.emitWs({
			organizationId,
			wsEvent: SSE_TO_WS_EVENT_MAP[WIDGET_SSE_EVENTS.VISITOR_UPDATED],
			data: data as Record<string, unknown>,
		});
		await this.emitSse(keys, WIDGET_SSE_EVENTS.VISITOR_UPDATED, data);
	}

	async visitorAssigned(
		organizationId: string,
		visitor: unknown,
	): Promise<void> {
		const data = { visitor };
		const visitorId = (visitor as { id?: string })?.id;
		const keys = visitorId
			? this.visitorScopeKeys(organizationId, visitorId)
			: this.visitorsKeys(organizationId);
		this.emitWs({
			organizationId,
			wsEvent: SSE_TO_WS_EVENT_MAP[WIDGET_SSE_EVENTS.VISITOR_ASSIGNED],
			data: data as Record<string, unknown>,
		});
		await this.emitSse(keys, WIDGET_SSE_EVENTS.VISITOR_ASSIGNED, data);
	}

	async visitorNoteCreated(
		organizationId: string,
		data: { visitorId: string; note: unknown },
	): Promise<void> {
		// Never the visitor key: notes are private to agents.
		const keys = this.visitorsKeys(organizationId);
		this.emitWs({
			organizationId,
			wsEvent: SSE_TO_WS_EVENT_MAP[WIDGET_SSE_EVENTS.VISITOR_NOTE_CREATED],
			data: data as unknown as Record<string, unknown>,
		});
		await this.emitSse(keys, WIDGET_SSE_EVENTS.VISITOR_NOTE_CREATED, data);
	}

	async conversationCreated(params: {
		conversationId: string;
		organizationId?: string | null;
		conversation: unknown;
	}): Promise<void> {
		const orgId =
			params.organizationId !== undefined
				? params.organizationId
				: (await this.resolveScope(params.conversationId)).organizationId;
		const keys = orgId
			? this.inboxKeys(orgId)
			: this.conversationKeys(params.conversationId);
		this.emitWs({
			conversationId: params.conversationId,
			organizationId: orgId,
			wsEvent: SSE_TO_WS_EVENT_MAP[WIDGET_SSE_EVENTS.CONVERSATION_CREATED],
			data: params.conversation as Record<string, unknown>,
		});
		await this.emitSse(
			keys,
			WIDGET_SSE_EVENTS.CONVERSATION_CREATED,
			params.conversation,
		);
	}

	async conversationUpdated(params: {
		conversationId: string;
		organizationId?: string | null;
		conversation: unknown;
	}): Promise<void> {
		const orgId =
			params.organizationId !== undefined
				? params.organizationId
				: (await this.resolveScope(params.conversationId)).organizationId;
		const data = params.conversation;
		const keys = orgId
			? this.inboxKeys(orgId)
			: this.conversationKeys(params.conversationId);
		this.emitWs({
			conversationId: params.conversationId,
			organizationId: orgId,
			wsEvent: SSE_TO_WS_EVENT_MAP[WIDGET_SSE_EVENTS.CONVERSATION_UPDATED],
			data: data as Record<string, unknown>,
		});
		await this.emitSse(keys, WIDGET_SSE_EVENTS.CONVERSATION_UPDATED, data);
	}

	/** Typing is WS-only (low latency, no need for SSE persistence). Publisher still centralizes the room. */
	typingUpdate(params: {
		conversationId: string;
		senderType: string;
		isTyping: boolean;
		senderId?: string;
	}): void {
		const data = {
			conversationId: params.conversationId,
			senderType: params.senderType,
			isTyping: params.isTyping,
			...(params.senderId ? { senderId: params.senderId } : {}),
		};
		// typing is conversation-scoped only; broadcast to others in room
		this.emitWs({
			conversationId: params.conversationId,
			wsEvent: SSE_TO_WS_EVENT_MAP[WIDGET_SSE_EVENTS.TYPING_UPDATE],
			data: data as Record<string, unknown>,
		});
		// no SSE — not needed
	}

	/**
	 * Pre-conversation push to a specific visitor.
	 * Widget opens `GET /sse/visitor/:visitorId` immediately after session-start,
	 * so this can deliver welcome prompts before a conversation exists. Publishes
	 * to `visitor:${visitorId}` (and the visitors room of the organization if
	 * given). The visitor receives only events in VISITOR_EVENTS (SseController).
	 */
	async publishToVisitor(params: {
		visitorId: string;
		organizationId?: string | null;
		event: WidgetSseEvent;
		data: unknown;
	}): Promise<void> {
		const keys = params.organizationId
			? this.visitorScopeKeys(params.organizationId, params.visitorId)
			: this.visitorKeys(params.visitorId);
		const wsEvent = SSE_TO_WS_EVENT_MAP[params.event] ?? params.event;
		// Visitor pre-conversation is SSE-primary; mirror to WS for symmetry if org known
		if (params.organizationId) {
			this.emitWs({
				organizationId: params.organizationId,
				wsEvent,
				data: params.data as Record<string, unknown>,
			});
		}
		await this.emitSse(keys, params.event, params.data);
	}
}
