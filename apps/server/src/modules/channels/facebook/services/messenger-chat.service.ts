import { Injectable } from "@nestjs/common";
import type { Conversation } from "@/generated/prisma/client";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import type { ChannelConnectionAccess } from "@/modules/channels/channels.service";
import { ConversationCacheService } from "@/shared/conversation-cache/conversation-cache.service";
import { messengerChatId } from "../types/messenger-chat-id";

export interface MessengerMessage {
	/** Facebook's id. A message with a known id is not saved again. */
	externalId: string;
	senderType: "VISITOR" | "AGENT";
	/** HTML that is safe to show. */
	content: string;
	createdAt: Date;
	replyToId?: string;
}

interface MessengerChat {
	connection: ChannelConnectionAccess;
	customerId: string;
	/** Asked only for a new conversation. */
	customerName: () => string | undefined | Promise<string | undefined>;
	/** At least one, oldest first. */
	messages: MessengerMessage[];
	/** The messages arrive now. Otherwise they are history from an import. */
	isLive: boolean;
}

/** Saves Messenger chats as conversations. */
@Injectable()
export class MessengerChatService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly conversationCache: ConversationCacheService,
	) {}

	find(connection: ChannelConnectionAccess, customerId: string) {
		const { organizationId, externalId: pageId } = connection;
		return this.prisma.conversation.findUnique({
			where: {
				organizationId_externalId: {
					organizationId,
					externalId: messengerChatId(pageId, customerId),
				},
			},
		});
	}

	/**
	 * Returns the ids of the messages that were new. If two calls create the same
	 * conversation at once, one of them throws and can be repeated.
	 */
	async save(chat: MessengerChat): Promise<string[]> {
		const existing = await this.find(chat.connection, chat.customerId);
		if (!existing) return this.create(chat);

		// An agent deleted this conversation. Only a new message of the customer
		// brings it back, because nobody would see that message otherwise.
		const customerWrites =
			chat.isLive && chat.messages.some((m) => m.senderType === "VISITOR");
		if (existing.deletedAt && !customerWrites) return [];
		return this.addMessages(existing, chat);
	}

	private async create(chat: MessengerChat): Promise<string[]> {
		const { connection, customerId, messages, isLive } = chat;
		const { organizationId, channel, externalId: pageId } = connection;
		const organization = { connect: { id: organizationId } };
		const name = (await chat.customerName()) || "Facebook user";
		const [{ createdAt }] = messages;
		const updatedAt = messages[messages.length - 1].createdAt;

		const conversation = await this.prisma.conversation.create({
			data: {
				organization,
				channel,
				externalId: messengerChatId(pageId, customerId),
				channelConnection: { connect: { id: connection.id } },
				visitorName: name,
				visitor: {
					create: { organization, name, createdAt, lastSeenAt: updatedAt },
				},
				createdAt,
				// The inbox sorts by this.
				updatedAt,
				messages: {
					createMany: {
						data: messages.map((message) => ({
							...message,
							// Old chats must not show up as unread.
							...(!isLive && message.senderType === "VISITOR"
								? { status: "READ" as const }
								: {}),
						})),
					},
				},
			},
			select: { messages: { select: { id: true } } },
		});
		return conversation.messages.map(({ id }) => id);
	}

	private async addMessages(
		existing: Conversation,
		{ connection, messages }: MessengerChat,
	): Promise<string[]> {
		const added = await this.prisma.$transaction(async (tx) => {
			const added = await tx.message.createManyAndReturn({
				data: messages.map((message) => ({
					...message,
					conversationId: existing.id,
				})),
				skipDuplicates: true,
				select: { id: true, senderType: true, createdAt: true },
			});
			if (!added.length && existing.channelConnectionId === connection.id) {
				return added;
			}

			const newest = (rows: typeof added) =>
				Math.max(...rows.map(({ createdAt }) => createdAt.getTime()));
			const fromCustomer = added.filter((m) => m.senderType === "VISITOR");
			await tx.conversation.update({
				where: { id: existing.id },
				data: {
					channelConnectionId: connection.id,
					updatedAt: new Date(Math.max(existing.updatedAt.getTime(), newest(added))),
					...(fromCustomer.length && {
						deletedAt: null,
						deletedById: null,
						...(existing.status === "CLOSED" && { status: "ACTIVE" as const }),
					}),
				},
			});
			if (fromCustomer.length && existing.visitorId) {
				const lastSeenAt = new Date(newest(fromCustomer));
				await tx.visitor.updateMany({
					where: {
						id: existing.visitorId,
						OR: [{ lastSeenAt: null }, { lastSeenAt: { lt: lastSeenAt } }],
					},
					data: { lastSeenAt },
				});
			}
			return added;
		});
		await this.conversationCache.deleteDetail(
			existing.organizationId,
			existing.id,
		);
		return added.map(({ id }) => id);
	}
}
