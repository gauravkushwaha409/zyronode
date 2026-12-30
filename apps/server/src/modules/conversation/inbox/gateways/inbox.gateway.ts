import {
	ForbiddenException,
	Logger,
	UseFilters,
	UseGuards,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import {
	ConnectedSocket,
	MessageBody,
	OnGatewayConnection,
	OnGatewayDisconnect,
	OnGatewayInit,
	SubscribeMessage,
	WebSocketGateway,
	WebSocketServer,
} from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { resolveSocketUser } from "../../../../common/auth/socket-user";
import { getCorsOrigins } from "../../../../common/cors";
import { OrganizationIdFrom } from "../../../../common/decorator/metadata/organization-id-from.decorator";
import { CurrentMembership } from "../../../../common/decorator/param/current-membership.decorator";
import { WsHttpExceptionFilter } from "../../../../common/filters/ws-http-exception.filter";
import { OrganizationMemberGuard } from "../../../../common/gaurds/organization-member.guard";
import {
	type Membership,
	OrganizationAccessService,
} from "../../../../common/organization-access/organization-access.service";
import { SseKey } from "../../../../infrastructure/sse/keys";
import { WebsocketService } from "../../../../infrastructure/websocket/websocket.service";
import { AGENT_ROOMS } from "../../../../shared/widget-events/agent-rooms";
import { WidgetEventsPublisher } from "../../../../shared/widget-events/widget-events.publisher";
import { MessageService } from "../../message/message.service";
import { ConversationService } from "../services/conversation.service";

interface SendMessagePayload {
	conversationId: string;
	content: string;
	messageType?: "TEXT" | "FILE" | "INTERNAL_NOTE";
	replyToId?: string;
}

interface TypingPayload {
	conversationId: string;
}

@WebSocketGateway({
	namespace: "/agent-inbox",
	cors: {
		origin: getCorsOrigins(),
		credentials: true,
	},
})
@UseFilters(WsHttpExceptionFilter)
export class InboxGateway
	implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
	@WebSocketServer()
	server!: Server;

	private readonly logger = new Logger(InboxGateway.name);

	constructor(
		private readonly jwtService: JwtService,
		private readonly messageService: MessageService,
		private readonly conversationService: ConversationService,
		private readonly websocketService: WebsocketService,
		private readonly widgetEvents: WidgetEventsPublisher,
		private readonly organizationAccessService: OrganizationAccessService,
	) {}

	/** Throws unless the agent belongs to the conversation's organization. */
	private async assertAgentOf(conversationId: string, userId: string) {
		const organizationId =
			await this.conversationService.getOrganizationId(conversationId);
		await this.organizationAccessService.getMembership(userId, organizationId);
	}

	afterInit() {
		this.websocketService.setServer(this.server);
	}

	async handleConnection(client: Socket) {
		try {
			client.data.user = await resolveSocketUser(this.jwtService, client);
			const user = client.data.user;
			if (user?.type === "AGENT") {
				this.logger.log(`Agent connected: ${user.id} (${client.id})`);
			} else {
				this.logger.log(`Visitor connected: ${client.id}`);
			}
		} catch (err) {
			this.logger.error(`Connection error: ${err}`);
			client.disconnect();
		}
	}

	handleDisconnect(client: Socket) {
		this.logger.log(`Client disconnected: ${client.id}`);
	}

	@SubscribeMessage("conversation:join")
	async handleConversationJoin(
		@ConnectedSocket() client: Socket,
		@MessageBody() data: { conversationId: string },
	) {
		const room = SseKey.conversation(data.conversationId);
		client.join(room);
		this.logger.log(`Client ${client.id} joined room ${room}`);
		return {
			event: "conversation:joined",
			data: { conversationId: data.conversationId },
		};
	}

	/** The room receives every message of the organization, like `sse/agent`. */
	@SubscribeMessage("agent:join")
	@UseGuards(OrganizationMemberGuard)
	@OrganizationIdFrom("body")
	async handleAgentJoin(
		@ConnectedSocket() client: Socket,
		@CurrentMembership() membership: Membership,
	) {
		const { organizationId, roleId, hasPermission } = membership;
		if (!hasPermission(AGENT_ROOMS.inbox)) {
			throw new ForbiddenException({
				message: "You do not have permission to read the inbox",
				error_code: "PERMISSION_DENIED",
			});
		}

		const room = SseKey.org(organizationId);
		client.join(room);
		// Lets a role change take the agent out of the organization's room.
		if (roleId) client.join(SseKey.role(organizationId, roleId));
		this.logger.log(`Agent ${client.data.user.id} joined org room ${room}`);
		return { event: "agent:joined", data: { organizationId } };
	}

	@SubscribeMessage("message:send")
	async handleMessageSend(
		@ConnectedSocket() client: Socket,
		@MessageBody() data: SendMessagePayload,
	) {
		const user = client.data.user;
		const senderType = user?.type ?? "VISITOR";
		const senderId = user?.type === "AGENT" ? user.id : undefined;
		if (senderId) await this.assertAgentOf(data.conversationId, senderId);

		const result = await this.messageService.create(
			data.conversationId,
			{
				content: data.content,
				messageType: data.messageType ?? "TEXT",
				replyToId: data.replyToId,
			},
			senderType,
			senderId,
		);

		// The visitor receives this event too, so never send internal notes.
		if (data.messageType !== "INTERNAL_NOTE") {
			await this.widgetEvents.messageCreated({
				conversationId: data.conversationId,
				message: result.data,
			});
		}

		return { event: "message:sent", data: result.data };
	}

	@SubscribeMessage("typing:start")
	handleTypingStart(
		@ConnectedSocket() client: Socket,
		@MessageBody() data: TypingPayload,
	) {
		const user = client.data.user;
		// Centralized typing — still direct to room for low latency, but via publisher
		void this.widgetEvents.typingUpdate({
			conversationId: data.conversationId,
			senderType: user?.type ?? "VISITOR",
			isTyping: true,
		});
		// Keep original room broadcast for immediate echo (publisher does same)
		client.to(SseKey.conversation(data.conversationId)).emit("typing:update", {
			conversationId: data.conversationId,
			senderType: user?.type ?? "VISITOR",
			isTyping: true,
		});
	}

	@SubscribeMessage("typing:stop")
	handleTypingStop(
		@ConnectedSocket() client: Socket,
		@MessageBody() data: TypingPayload,
	) {
		const user = client.data.user;
		void this.widgetEvents.typingUpdate({
			conversationId: data.conversationId,
			senderType: user?.type ?? "VISITOR",
			isTyping: false,
		});
		client.to(SseKey.conversation(data.conversationId)).emit("typing:update", {
			conversationId: data.conversationId,
			senderType: user?.type ?? "VISITOR",
			isTyping: false,
		});
	}

	@SubscribeMessage("conversation:status")
	async handleConversationStatus(
		@ConnectedSocket() client: Socket,
		@MessageBody() data: { conversationId: string; status: string },
	) {
		const user = client.data.user;
		if (user?.type !== "AGENT") {
			return { event: "error", data: { message: "Unauthorized" } };
		}

		await this.assertAgentOf(data.conversationId, user.id);

		// SSE/WS fanout is now owned by ConversationService via InboxSsePublisher
		const result = await this.conversationService.updateStatus(
			data.conversationId,
			data.status as "ACTIVE" | "IDLE" | "CLOSED" | "PENDING",
		);

		return { event: "conversation:status:updated", data: result.data };
	}
}
