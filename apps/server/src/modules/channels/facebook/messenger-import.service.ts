import { InjectQueue } from "@nestjs/bullmq";
import { Injectable } from "@nestjs/common";
import type { Queue } from "bullmq";
import { PrismaService } from "../../../infrastructure/prisma/prisma.service";
import { ConversationCacheService } from "../../../shared/conversation-cache/conversation-cache.service";
import {
	type ChannelConnectionAccess,
	ChannelsService,
} from "../channels.service";
import {
	type FacebookChat,
	FacebookGraphClient,
} from "./facebook-graph.client";
import { toMessageRows } from "./messenger-chat.mapper";

export const MESSENGER_IMPORT_QUEUE = "messenger-import";

const FAILED_JOB_AGE_SECONDS = 30 * 24 * 60 * 60;

export type ImportStatus = "idle" | "running" | "failed";

/** Copies the chats that a Facebook Page already has into the inbox. */
@Injectable()
export class MessengerImportService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly channels: ChannelsService,
		private readonly graph: FacebookGraphClient,
		private readonly conversationCache: ConversationCacheService,
		@InjectQueue(MESSENGER_IMPORT_QUEUE) private readonly queue: Queue,
	) {}

	/** Does nothing if an import of this Page is already running. */
	async start(connectionId: string): Promise<void> {
		// A finished job is deleted, a failed one stays to be shown. The queue
		// ignores a job whose id it already has.
		const job = await this.queue.getJob(connectionId);
		if (await job?.isFailed()) await job?.remove();
		await this.queue.add(
			"import",
			{},
			{
				jobId: connectionId,
				attempts: 3,
				backoff: { type: "exponential", delay: 10_000 },
				removeOnComplete: true,
				removeOnFail: { age: FAILED_JOB_AGE_SECONDS },
			},
		);
	}

	async status(connectionId: string): Promise<ImportStatus> {
		const job = await this.queue.getJob(connectionId);
		if (!job) return "idle";
		const state = await job.getState();
		// "unknown" and "completed": it finished between the two calls.
		if (state === "unknown" || state === "completed") return "idle";
		return state === "failed" ? "failed" : "running";
	}

	/** Safe to repeat: known messages are skipped. */
	async run(connectionId: string): Promise<void> {
		const connection = await this.channels.access(connectionId);
		// The Page was disconnected in the meantime.
		if (!connection) return;

		const chats = this.graph.chats(connection.externalId, connection.accessToken);
		for await (const chat of chats) await this.save(connection, chat);
	}

	private async save(connection: ChannelConnectionAccess, chat: FacebookChat) {
		const { id: channelConnectionId, organizationId, channel } = connection;
		const pageId = connection.externalId;
		const customer = chat.participants?.data.find(({ id }) => id !== pageId);
		const messages = toMessageRows(chat, pageId);
		const newest = messages.at(-1);
		if (!customer || !newest) return;

		// Not Facebook's chat id: new messages name only the Page and the customer.
		const externalId = `${channel}:${pageId}:${customer.id}`;
		const existing = await this.prisma.conversation.findUnique({
			where: { organizationId_externalId: { organizationId, externalId } },
		});
		// An agent deleted this conversation.
		if (existing?.deletedAt) return;

		if (!existing) {
			const name = customer.name || "Facebook user";
			const organization = { connect: { id: organizationId } };
			const [{ createdAt }] = messages;
			await this.prisma.conversation.create({
				data: {
					organization,
					channel,
					externalId,
					channelConnection: { connect: { id: channelConnectionId } },
					visitorName: name,
					visitor: {
						create: {
							organization,
							name,
							createdAt,
							lastSeenAt: newest.createdAt,
						},
					},
					createdAt,
					// The inbox sorts by this.
					updatedAt: newest.createdAt,
					messages: {
						createMany: {
							// Old chats must not show up as unread.
							data: messages.map((message) => ({
								...message,
								status: "READ" as const,
							})),
						},
					},
				},
			});
			return;
		}

		const hasNews = await this.prisma.$transaction(async (tx) => {
			const added = await tx.message.createManyAndReturn({
				data: messages.map((message) => ({
					...message,
					conversationId: existing.id,
				})),
				skipDuplicates: true,
				select: { senderType: true, createdAt: true },
			});
			if (!added.length && existing.channelConnectionId === channelConnectionId) {
				return false;
			}
			const times = added.map(({ createdAt }) => createdAt.getTime());
			const customerWrote = added.some((m) => m.senderType === "VISITOR");
			await tx.conversation.update({
				where: { id: existing.id },
				data: {
					channelConnectionId,
					updatedAt: new Date(Math.max(existing.updatedAt.getTime(), ...times)),
					...(customerWrote && existing.status === "CLOSED"
						? { status: "ACTIVE" }
						: {}),
				},
			});
			return true;
		});
		if (hasNews) {
			await this.conversationCache.deleteDetail(organizationId, existing.id);
		}
	}
}
