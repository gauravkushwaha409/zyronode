import { InjectQueue } from "@nestjs/bullmq";
import { Inject, Injectable, Logger } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import type { Queue } from "bullmq";
import { channelsConfig } from "@/config";
import type { Prisma } from "@/generated/prisma/client";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import {
	type ChannelConnectionAccess,
	ChannelsService,
} from "@/modules/channels/channels.service";
import { textToHtml } from "@/modules/channels/message-text";
import { ConversationCacheService } from "@/shared/conversation-cache/conversation-cache.service";
import { WidgetEventsPublisher } from "@/shared/widget-events/widget-events.publisher";
import { toWebhookContent } from "../mappers/messenger-chat.mapper";
import type {
	MessengerEvent,
	MessengerReferral,
	MessengerWebhookBody,
} from "../types/messenger-webhook.types";
import { FacebookGraphClient } from "./facebook-graph.client";
import { MessengerChatService } from "./messenger-chat.service";

export const MESSENGER_WEBHOOK_QUEUE = "messenger-webhook";

/**
 * The customer can receive or read a reply before we have saved it. Then there
 * would be nothing to mark yet.
 */
const RECEIPT_DELAY_MS = 2000;
const FAILED_JOB_AGE_SECONDS = 7 * 24 * 60 * 60;

export interface MessengerEventJob {
	pageId: string;
	event: MessengerEvent;
}

/** Who an event is about, and when it happened. */
interface EventContext {
	connection: ChannelConnectionAccess;
	customerId: string;
	time: Date;
}

/** Brings the events that Facebook sends into the inbox. */
@Injectable()
export class MessengerWebhookService {
	private readonly logger = new Logger(MessengerWebhookService.name);

	constructor(
		@InjectQueue(MESSENGER_WEBHOOK_QUEUE)
		private readonly queue: Queue<MessengerEventJob>,
		@Inject(channelsConfig.KEY)
		private readonly config: ConfigType<typeof channelsConfig>,
		private readonly prisma: PrismaService,
		private readonly channels: ChannelsService,
		private readonly chats: MessengerChatService,
		private readonly graph: FacebookGraphClient,
		private readonly conversationCache: ConversationCacheService,
		private readonly widgetEvents: WidgetEventsPublisher,
	) {}

	/** One job per event, so that one bad event does not repeat the others. */
	async enqueue(body: MessengerWebhookBody): Promise<void> {
		if (body.object !== "page") return;
		const jobs = (body.entry ?? []).flatMap(({ id, messaging, standby }) =>
			[...(messaging ?? []), ...(standby ?? [])]
				.filter((event) => !this.isOwnReply(event))
				.map((event) => ({
					name: "event",
					data: { pageId: id, event },
					opts: {
						attempts: 5,
						backoff: { type: "exponential", delay: 2000 },
						delay: event.delivery || event.read ? RECEIPT_DELAY_MS : 0,
						removeOnComplete: true,
						removeOnFail: { age: FAILED_JOB_AGE_SECONDS },
					},
				})),
		);
		if (jobs.length) await this.queue.addBulk(jobs);
	}

	/** Safe to repeat: Facebook can send the same event more than once. */
	async handle({ pageId, event }: MessengerEventJob): Promise<void> {
		if (event.policy_enforcement) {
			const { action, reason = "no reason" } = event.policy_enforcement;
			this.logger.warn(`Facebook policy: ${action} for Page ${pageId}: ${reason}`);
			return;
		}

		const { message } = event;
		const customerId = (message?.is_echo ? event.recipient : event.sender)?.id;
		if (!customerId) return;
		const connection = await this.channels.accessByAccount("messenger", pageId);
		// The Page was disconnected.
		if (!connection) return;

		const time = new Date(Number(event.timestamp) || Date.now());
		const context = { connection, customerId, time };
		if (message) await this.onMessage(context, message);
		else if (event.message_edit) await this.onEdit(context, event.message_edit);
		else if (event.delivery) await this.onDelivery(context, event.delivery);
		else if (event.read) await this.onRead(context, event.read);
		else if (event.reaction) await this.onReaction(context, event.reaction);
		else if (event.postback) await this.onPostback(context, event.postback);
		else if (event.referral) await this.saveReferral(context, event.referral);
	}

	/** An agent sent it from our inbox, where it is already saved. */
	private isOwnReply({ message }: MessengerEvent): boolean {
		return (
			!!message?.is_echo &&
			message.app_id !== undefined &&
			String(message.app_id) === this.config.facebook.appId
		);
	}

	private async onMessage(
		context: EventContext,
		message: NonNullable<MessengerEvent["message"]>,
	) {
		const repliedTo =
			message.reply_to?.mid &&
			(await this.findMessage(context, message.reply_to.mid));
		await this.saveMessage(context, {
			externalId: message.mid,
			senderType: message.is_echo ? "AGENT" : "VISITOR",
			content: toWebhookContent(message),
			...(repliedTo && { replyToId: repliedTo.id }),
		});
		if (message.referral) await this.saveReferral(context, message.referral);
	}

	/** The customer clicked a button, such as "Get Started". */
	private async onPostback(
		context: EventContext,
		{ mid, title, referral }: NonNullable<MessengerEvent["postback"]>,
	) {
		await this.saveMessage(context, {
			externalId: mid ?? `postback:${context.time.getTime()}`,
			senderType: "VISITOR",
			content: textToHtml(title || "[Button]"),
		});
		if (referral) await this.saveReferral(context, referral);
	}

	private async saveMessage(
		{ connection, customerId, time }: EventContext,
		message: {
			externalId: string;
			senderType: "VISITOR" | "AGENT";
			content: string;
			replyToId?: string;
		},
	) {
		const added = await this.chats.save({
			connection,
			customerId,
			customerName: () => this.customerName(connection, customerId),
			messages: [{ ...message, createdAt: time }],
			isLive: true,
		});
		await this.publish("messageCreated", connection, added);
	}

	private async onEdit(
		context: EventContext,
		{ mid, text = "" }: NonNullable<MessengerEvent["message_edit"]>,
	) {
		const { time } = context;
		const message = await this.findMessage(context, mid);
		// Events can arrive in the wrong order.
		if (!message || (message.editedAt && message.editedAt >= time)) return;
		await this.prisma.message.update({
			where: { id: message.id },
			data: { content: textToHtml(text), isEdited: true, editedAt: time },
		});
		await this.publish("messageUpdated", context.connection, [message.id]);
	}

	private async onReaction(
		context: EventContext,
		{ mid, action, emoji }: NonNullable<MessengerEvent["reaction"]>,
	) {
		const message = await this.findMessage(context, mid);
		if (!message) return;
		await this.prisma.message.update({
			where: { id: message.id },
			data: { reaction: action === "react" ? (emoji ?? null) : null },
		});
		await this.publish("messageUpdated", context.connection, [message.id]);
	}

	private onDelivery(
		context: EventContext,
		{ mids = [], watermark }: NonNullable<MessengerEvent["delivery"]>,
	) {
		return this.markReplies(context, "DELIVERED", {
			status: "SENT",
			OR: [
				{ externalId: { in: mids } },
				{ createdAt: { lte: new Date(watermark) } },
			],
		});
	}

	private onRead(
		context: EventContext,
		{ watermark }: NonNullable<MessengerEvent["read"]>,
	) {
		return this.markReplies(context, "READ", {
			status: { not: "READ" },
			createdAt: { lte: new Date(watermark) },
		});
	}

	private async markReplies(
		{ connection, customerId }: EventContext,
		status: "DELIVERED" | "READ",
		where: Prisma.MessageWhereInput,
	) {
		const conversation = await this.chats.find(connection, customerId);
		if (!conversation) return;
		const marked = await this.prisma.message.updateManyAndReturn({
			where: {
				...where,
				conversationId: conversation.id,
				senderType: "AGENT",
				// Internal notes were never sent to the customer.
				messageType: { not: "INTERNAL_NOTE" },
			},
			data: { status },
			select: { id: true },
		});
		await this.publish(
			"messageUpdated",
			connection,
			marked.map(({ id }) => id),
		);
	}

	private async saveReferral(
		{ connection, customerId, time }: EventContext,
		{ source, type, ref, ad_id: adId }: MessengerReferral,
	) {
		const conversation = await this.chats.find(connection, customerId);
		if (!conversation) return;
		await this.prisma.conversation.update({
			where: { id: conversation.id },
			data: {
				metadata: {
					...(conversation.metadata as Prisma.JsonObject | null),
					referral: { source, type, ref, adId, at: time.toISOString() },
				},
				// Not a new message, so the chat keeps its place in the inbox.
				updatedAt: conversation.updatedAt,
			},
		});
		await this.conversationCache.deleteDetail(
			connection.organizationId,
			conversation.id,
		);
	}

	private async findMessage(
		{ connection, customerId }: EventContext,
		externalId: string,
	) {
		const conversation = await this.chats.find(connection, customerId);
		if (!conversation) return null;
		return this.prisma.message.findUnique({
			where: {
				conversationId_externalId: {
					conversationId: conversation.id,
					externalId,
				},
			},
		});
	}

	/** A missing name must not stop the message. */
	private async customerName(
		{ externalId: pageId, accessToken }: ChannelConnectionAccess,
		customerId: string,
	) {
		try {
			return await this.graph.customerName(pageId, accessToken, customerId);
		} catch (error) {
			this.logger.warn(`No name of customer: ${(error as Error).message}`);
			return undefined;
		}
	}

	/** Shows the messages in open inboxes. */
	private async publish(
		event: "messageCreated" | "messageUpdated",
		{ organizationId }: ChannelConnectionAccess,
		messageIds: string[],
	) {
		if (!messageIds.length) return;
		const messages = await this.prisma.message.findMany({
			where: { id: { in: messageIds }, deletedAt: null },
			orderBy: { createdAt: "asc" },
			include: {
				replyTo: {
					select: { id: true, content: true, senderType: true, senderId: true },
				},
			},
		});
		for (const message of messages) {
			const { conversationId } = message;
			await this.conversationCache.deleteDetail(organizationId, conversationId);
			await this.widgetEvents[event]({ conversationId, organizationId, message });
		}
	}
}
