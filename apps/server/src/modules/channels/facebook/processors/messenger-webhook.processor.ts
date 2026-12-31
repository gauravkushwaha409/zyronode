import { OnWorkerEvent, Processor, WorkerHost } from "@nestjs/bullmq";
import { Logger } from "@nestjs/common";
import type { Job } from "bullmq";
import {
	MESSENGER_WEBHOOK_QUEUE,
	type MessengerEventJob,
	MessengerWebhookService,
} from "../services/messenger-webhook.service";

@Processor(MESSENGER_WEBHOOK_QUEUE, { concurrency: 5 })
export class MessengerWebhookProcessor extends WorkerHost {
	private readonly logger = new Logger(MessengerWebhookProcessor.name);

	constructor(private readonly webhook: MessengerWebhookService) {
		super();
	}

	process(job: Job<MessengerEventJob>): Promise<void> {
		return this.webhook.handle(job.data);
	}

	@OnWorkerEvent("failed")
	onFailed(job: Job<MessengerEventJob> | undefined, error: Error) {
		this.logger.error(
			`Messenger event ${job?.id} of Page ${job?.data.pageId} failed (attempt ${job?.attemptsMade}): ${error.message}`,
		);
	}
}
