import { OnWorkerEvent, Processor, WorkerHost } from "@nestjs/bullmq";
import { Logger } from "@nestjs/common";
import type { Job } from "bullmq";
import { MESSENGER_IMPORT_QUEUE } from "../constants/messenger-import.constants";
import { MessengerImportService } from "../services/messenger-import.service";

/** The job id is the id of the channel connection. */
@Processor(MESSENGER_IMPORT_QUEUE, { concurrency: 3 })
export class MessengerImportProcessor extends WorkerHost {
	private readonly logger = new Logger(MessengerImportProcessor.name);

	constructor(private readonly messengerImport: MessengerImportService) {
		super();
	}

	process(job: Job): Promise<void> {
		return this.messengerImport.run(job.id as string);
	}

	@OnWorkerEvent("failed")
	onFailed(job: Job | undefined, error: Error) {
		this.logger.error(
			`Messenger import of ${job?.id} failed (attempt ${job?.attemptsMade}): ${error.message}`,
		);
	}
}
