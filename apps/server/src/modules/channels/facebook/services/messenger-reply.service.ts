import {
	BadGatewayException,
	BadRequestException,
	type HttpException,
	Injectable,
	Logger,
} from "@nestjs/common";
import type { Conversation } from "@/generated/prisma/client";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { ChannelsService } from "@/modules/channels/channels.service";
import { htmlToText, textToHtml } from "@/modules/channels/message-text";
import { FacebookGraph } from "../types/facebook-graph.types";
import { parseMessengerChatId } from "../types/messenger-chat-id";
import { FacebookGraphClient } from "./facebook-graph.client";

/** Facebook's limit for one message. */
const MAX_CHARACTERS = 2000;

interface Reply {
	/** HTML from the inbox editor. */
	content: string;
	messageType?: string;
	replyToId?: string;
}

/** Sends answers of agents to customers in Messenger. */
@Injectable()
export class MessengerReplyService {
	private readonly logger = new Logger(MessengerReplyService.name);

	constructor(
		private readonly prisma: PrismaService,
		private readonly channels: ChannelsService,
		private readonly graph: FacebookGraphClient,
	) {}

	/**
	 * Returns what to save: Facebook's message id, the content as the customer
	 * sees it, and the time. Throws if Facebook did not accept the message.
	 */
	async send(
		conversation: Conversation,
		reply: Reply,
	): Promise<{ externalId: string; content: string; createdAt: Date }> {
		const text = this.toText(reply);
		const connection =
			conversation.channelConnectionId &&
			(await this.channels.access(conversation.channelConnectionId));
		if (!connection || !conversation.externalId) {
			throw new BadRequestException({
				message: "Connect this Facebook Page again to answer its chats",
				error_code: "CHANNEL_NOT_CONNECTED",
			});
		}

		const { pageId, customerId } = parseMessengerChatId(conversation.externalId);
		// The time before sending. Facebook reports "read until" with its own time
		// of the message, which can be earlier than the end of this call.
		const createdAt = new Date();
		try {
			const externalId = await this.graph.sendMessage({
				pageId,
				pageToken: connection.accessToken,
				customerId,
				text,
				replyToMessageId: await this.externalMessageId(
					conversation.id,
					reply.replyToId,
				),
			});
			return { externalId, content: textToHtml(text), createdAt };
		} catch (error) {
			this.logger.error(
				`Messenger reply in ${conversation.id} failed: ${(error as Error).message}`,
			);
			throw toHttpException(error);
		}
	}

	private toText({ content, messageType }: Reply): string {
		// A voice message has only an audio tag, so it has no text either.
		const text = messageType === "FILE" ? "" : htmlToText(content);
		if (!text) {
			throw new BadRequestException({
				message: "Only text can be sent to Messenger",
				error_code: "CHANNEL_TEXT_ONLY",
			});
		}
		if ([...text].length > MAX_CHARACTERS) {
			throw new BadRequestException({
				message: `A Messenger message can have at most ${MAX_CHARACTERS} characters`,
				error_code: "CHANNEL_MESSAGE_TOO_LONG",
			});
		}
		return text;
	}

	/** Internal notes have no id on Facebook. */
	private async externalMessageId(conversationId: string, messageId?: string) {
		if (!messageId) return undefined;
		const message = await this.prisma.message.findFirst({
			where: { id: messageId, conversationId },
			select: { externalId: true },
		});
		return message?.externalId ?? undefined;
	}
}

/** Meta's codes: developers.facebook.com/docs/messenger-platform/error-codes */
function toHttpException(error: unknown): HttpException {
	if (!(error instanceof FacebookGraph.ApiError)) {
		// A timeout, for example. Sending again could reach the customer twice.
		return new BadGatewayException({
			message:
				"Facebook did not confirm this message. Sync the Page to see if it was sent",
			error_code: "CHANNEL_REPLY_UNCONFIRMED",
		});
	}
	const { code, subcode } = error;
	if (subcode === 2534022 || subcode === 2018278) {
		return new BadRequestException({
			message:
				"Facebook allows answers only within 24 hours after the customer's last message",
			error_code: "CHANNEL_REPLY_WINDOW_CLOSED",
		});
	}
	if (code === 551 || subcode === 1545041 || subcode === 2018108) {
		return new BadRequestException({
			message: "This customer cannot receive messages from your Page right now",
			error_code: "CHANNEL_CUSTOMER_UNAVAILABLE",
		});
	}
	if (code === 190) {
		return new BadRequestException({
			message: "Facebook access has ended. Connect this Facebook Page again",
			error_code: "CHANNEL_NOT_CONNECTED",
		});
	}
	if (subcode === 2018028) {
		return new BadRequestException({
			message:
				"Until Meta approves the app, you can answer only people who have a role on it",
			error_code: "CHANNEL_APP_NOT_APPROVED",
		});
	}
	if (code === 4 || code === 613) {
		return new BadGatewayException({
			message: "Too many messages to Facebook. Try again in a few minutes",
			error_code: "CHANNEL_RATE_LIMITED",
		});
	}
	return new BadGatewayException({
		message: "Facebook did not accept this message",
		error_code: "CHANNEL_REPLY_FAILED",
	});
}
