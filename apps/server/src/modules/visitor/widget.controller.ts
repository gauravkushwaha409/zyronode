import {
	Body,
	Controller,
	Delete,
	Get,
	Headers,
	HttpCode,
	Inject,
	Param,
	Post,
	Query,
	Req,
	Res,
	UnauthorizedException,
} from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from "@nestjs/swagger";
import type { Request, Response } from "express";
import { appConfig } from "@/config";
import { CallsService } from "@/modules/calls/calls.service";
import { VisitorCallTokenDto } from "@/modules/calls/dto/call.dto";
import { TurnService } from "@/modules/calls/turn.service";
import { CreateConversationDto } from "@/modules/conversation/inbox/dto/create-conversation.dto";
import { ConversationService } from "@/modules/conversation/inbox/services/conversation.service";
import { ListMessagesDto } from "@/modules/conversation/message/dto/list-messages.dto";
import { SendMessageDto } from "@/modules/conversation/message/dto/send-message.dto";
import { MessageService } from "@/modules/conversation/message/message.service";
import { RegisterWidgetPushTokenDto } from "@/shared/notifications/dto/register-push-token.dto";
import { PushTokensService } from "@/shared/notifications/push-tokens.service";
import { WidgetEventsPublisher } from "@/shared/widget-events/widget-events.publisher";
import { StartVisitorSessionDto } from "./dto/start-visitor-session.dto";
import { VISITOR_SESSION_COOKIE } from "./visitor.controller";
import { VisitorService } from "./visitor.service";

const VISITOR_SESSION_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

@ApiTags("Widget")
@Controller("widget")
export class WidgetController {
	constructor(
		private readonly visitorService: VisitorService,
		private readonly conversationService: ConversationService,
		private readonly messageService: MessageService,
		private readonly widgetEvents: WidgetEventsPublisher,
		private readonly callsService: CallsService,
		private readonly turnService: TurnService,
		private readonly pushTokens: PushTokensService,
		@Inject(appConfig.KEY) private readonly app: ConfigType<typeof appConfig>,
	) {}

	/**
	 * Public - widget entry point. Mirrors POST /organizations/:id/visitors/session-start
	 * but lives under the widget prefix so the embed has a single cohesive surface:
	 *   POST /api/v1/widget/organizations/:organizationId/session
	 * Sets httpOnly visitor_session cookie (Visitor.externalId) and returns visitor row.
	 */
	@Post("organizations/:organizationId/session")
	@ApiOperation({ summary: "Start widget visitor session (public)" })
	@ApiParam({ name: "organizationId", description: "Organization ID" })
	@ApiResponse({
		status: 201,
		description: "Session started and visitor returned",
	})
	@ApiResponse({ status: 404, description: "Organization not found" })
	sessionStart(
		@Param("organizationId") organizationId: string,
		@Body() dto: StartVisitorSessionDto,
		@Req() req: Request,
		@Res({ passthrough: true }) res: Response,
	) {
		const ip =
			(req.headers["x-forwarded-for"] as string) ?? req.socket.remoteAddress;
		const existingSessionId = req.cookies?.[VISITOR_SESSION_COOKIE] as
			| string
			| undefined;

		return this.visitorService
			.startSession(organizationId, ip, existingSessionId, dto)
			.then(({ visitor, sessionId }) => {
				res.cookie(VISITOR_SESSION_COOKIE, sessionId, {
					httpOnly: true,
					sameSite: this.app.isProduction ? "none" : "lax",
					secure: this.app.isProduction,
					path: "/",
					maxAge: VISITOR_SESSION_MAX_AGE_MS,
				});
				return {
					message: "Visitor session started successfully",
					data: visitor,
				};
			});
	}

	/**
	 * Public - lazy conversation creation for the widget.
	 * Mirrors POST /conversations but namespaced for the widget.
	 *   POST /api/v1/widget/conversations
	 */
	@Post("conversations")
	@ApiOperation({ summary: "Create conversation from widget (public)" })
	@ApiResponse({ status: 201, description: "Conversation created" })
	createConversation(@Body() dto: CreateConversationDto, @Req() req: Request) {
		const ip =
			(req.headers["x-forwarded-for"] as string) ?? req.socket.remoteAddress;
		const userAgent = req.headers["user-agent"];
		return this.conversationService.create(dto, ip, userAgent);
	}

	/**
	 * Public - list messages for a widget conversation.
	 * Mirrors GET /conversations/:id/messages.
	 *   GET /api/v1/widget/conversations/:conversationId/messages
	 */
	@Get("conversations/:conversationId/messages")
	@ApiOperation({ summary: "List messages for widget conversation (public)" })
	@ApiParam({ name: "conversationId", description: "Conversation ID" })
	@ApiResponse({ status: 200, description: "Messages returned" })
	@ApiResponse({ status: 404, description: "Conversation not found" })
	async findMessages(
		@Param("conversationId") conversationId: string,
		@Query() query: ListMessagesDto,
	) {
		await this.conversationService.assertWidgetConversation(conversationId);
		return this.messageService.findByConversation(conversationId, {
			limit: query.limit,
			cursor: query.cursor,
			direction: query.direction,
			excludeInternalNotes: true,
		});
	}

	/**
	 * Public - send message as visitor via widget.
	 * Mirrors POST /conversations/:id/messages/visitor and broadcasts to both
	 * WS rooms and SSE (org + conversation keys) so agent inbox updates live.
	 *   POST /api/v1/widget/conversations/:conversationId/messages
	 */
	@Post("conversations/:conversationId/messages")
	@ApiOperation({ summary: "Send message as visitor via widget (public)" })
	@ApiParam({ name: "conversationId", description: "Conversation ID" })
	@ApiResponse({ status: 201, description: "Message sent" })
	@ApiResponse({ status: 404, description: "Conversation not found" })
	async sendVisitorMessage(
		@Param("conversationId") conversationId: string,
		@Body() dto: SendMessageDto,
	) {
		await this.conversationService.assertWidgetConversation(conversationId);
		const result = await this.messageService.create(
			conversationId,
			dto,
			"VISITOR",
		);
		await this.widgetEvents.messageCreated({
			conversationId,
			message: result.data,
		});
		return result;
	}

	/**
	 * Public - mints a short-lived call token so the visitor's browser can
	 * connect to the /calls signaling namespace. The browser is identified
	 * by the httpOnly visitor_session cookie; the conversation must belong
	 * to that visitor. Media stays peer-to-peer; the token only scopes
	 * signaling to one conversation.
	 */
	@Post("calls/token")
	@ApiOperation({ summary: "Mint a short-lived call token for this visitor" })
	@ApiResponse({ status: 201, description: "Visitor call token" })
	getCallToken(@Req() req: Request, @Body() dto: VisitorCallTokenDto) {
		const sessionId = req.cookies?.[VISITOR_SESSION_COOKIE] as string | undefined;
		return this.callsService.createVisitorCallToken(
			sessionId,
			dto.organizationId,
			dto.conversationId,
		);
	}

	/**
	 * Public - STUN/TURN servers for the visitor's browser, scoped to its
	 * session cookie like the token endpoint above.
	 */
	@Get("calls/ice-servers")
	@ApiOperation({ summary: "Get ICE servers for this visitor" })
	@ApiResponse({ status: 200, description: "ICE servers for WebRTC" })
	async getVisitorIceServers(
		@Req() req: Request,
		@Query("organizationId") organizationId: string,
	) {
		const sessionId = req.cookies?.[VISITOR_SESSION_COOKIE] as string | undefined;
		if (!sessionId || !organizationId) {
			throw new UnauthorizedException("No visitor session");
		}
		const visitor = await this.visitorService.findBySession(
			sessionId,
			organizationId,
		);
		if (!visitor) {
			throw new UnauthorizedException("Unknown visitor session");
		}
		return this.turnService.getIceServers(`visitor:${visitor.id}`);
	}

	/**
	 * Public - registers this browser's FCM Web Push token for the visitor
	 * identified by the session cookie. The organization id in the body is
	 * only a scope hint; ownership is always derived from the cookie.
	 */
	@Post("push/tokens")
	@ApiOperation({ summary: "Register this widget browser's push token" })
	@ApiResponse({ status: 201, description: "Push token registered" })
	async registerPushToken(
		@Req() req: Request,
		@Body() dto: RegisterWidgetPushTokenDto,
		@Headers("user-agent") userAgent?: string,
	) {
		const sessionId = req.cookies?.[VISITOR_SESSION_COOKIE] as string | undefined;
		if (!sessionId) throw new UnauthorizedException("No visitor session");
		const visitor = await this.visitorService.findBySession(
			sessionId,
			dto.organizationId,
		);
		if (!visitor) throw new UnauthorizedException("Unknown visitor session");

		const row = await this.pushTokens.registerForVisitor(
			visitor.id,
			dto.organizationId,
			{ token: dto.token, userAgent: dto.userAgent ?? userAgent },
		);
		return { message: "Push token registered", data: { id: row.id } };
	}

	@Delete("push/tokens/:token")
	@HttpCode(200)
	@ApiOperation({ summary: "Unregister this widget browser's push token" })
	@ApiParam({ name: "token", description: "FCM registration token" })
	@ApiResponse({ status: 200, description: "Token removed" })
	async removePushToken(@Req() req: Request, @Param("token") token: string) {
		const sessionId = req.cookies?.[VISITOR_SESSION_COOKIE] as string | undefined;
		const organizationId = req.query.organizationId as string | undefined;
		if (!sessionId || !organizationId) {
			throw new UnauthorizedException("No visitor session");
		}
		const visitor = await this.visitorService.findBySession(
			sessionId,
			organizationId,
		);
		if (!visitor) throw new UnauthorizedException("Unknown visitor session");
		await this.pushTokens.removeForVisitor(visitor.id, token);
		return { message: "Push token removed", data: null };
	}
}
