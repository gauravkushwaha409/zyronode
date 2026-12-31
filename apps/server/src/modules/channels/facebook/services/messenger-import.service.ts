import { InjectQueue } from "@nestjs/bullmq";
import { Injectable } from "@nestjs/common";
import type { Queue } from "bullmq";
import { ChannelsService } from "@/modules/channels/channels.service";
import { MESSENGER_IMPORT_QUEUE } from "../constants/messenger-import.constants";
import { toMessageRows } from "../mappers/messenger-chat.mapper";
import type { ImportStatus } from "../types/import-status.type";
import { FacebookGraphClient } from "./facebook-graph.client";
import { MessengerChatService } from "./messenger-chat.service";
import { MessengerSubscriptionService } from "./messenger-subscription.service";

const FAILED_JOB_AGE_SECONDS = 30 * 24 * 60 * 60;

/**
 * Copies the chats that a Facebook Page already has into the inbox, and turns
 * on the events for its new messages.
 */
@Injectable()
export class MessengerImportService {
	constructor(
		private readonly channels: ChannelsService,
		private readonly graph: FacebookGraphClient,
		private readonly chats: MessengerChatService,
		private readonly subscription: MessengerSubscriptionService,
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

	async status(connectionId: string): Promise<ImportStatus.Type> {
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

		// Before the import, so that no message falls between the two. If it does
		// not work, the old chats are still worth importing.
		const subscriptionError = await this.subscription.start(connection).then(
			() => null,
			(error: Error) => error,
		);

		const pageId = connection.externalId;
		for await (const chat of this.graph.chats(pageId, connection.accessToken)) {
			const customer = chat.participants?.data.find(({ id }) => id !== pageId);
			const messages = toMessageRows(chat, pageId);
			if (!customer || !messages.length) continue;
			await this.chats.save({
				connection,
				customerId: customer.id,
				customerName: () => customer.name,
				messages,
				isLive: false,
			});
		}

		if (subscriptionError) throw subscriptionError;
	}
}
