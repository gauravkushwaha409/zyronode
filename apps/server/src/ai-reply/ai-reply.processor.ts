import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Injectable, Logger } from "@nestjs/common";
import type { Job } from "bullmq";
import {
	AI_REPLY_JOB,
	AI_REPLY_QUEUE_NAME,
} from "./constants/ai-reply.constants";

/** Job payload enqueued when a visitor sends a message. */
export interface AiReplyJobData {
	conversationId: string;
	messageId: string;
	organizationId: string;
}

/**
 * Bull queue worker for AI auto-replies. When a visitor sends a message and
 * the org's participation mode is AI_FIRST, this worker generates a reply
 * from the knowledge base and posts it as an AI message.
 *
 * Wiring only for now — the decision tree (settings check, staleness guard,
 * RAG answer / polite handoff, message insert, SSE broadcast) lands in the
 * next step. Writes the AI message directly via Prisma instead of going
 * through MessageService, so MessageModule can import this module for the
 * queue without creating a circular dependency.
 */
@Processor(AI_REPLY_QUEUE_NAME)
@Injectable()
export class AiReplyProcessor extends WorkerHost {
	private readonly logger = new Logger(AiReplyProcessor.name);

	async process(job: Job): Promise<unknown> {
		switch (job.name) {
			case AI_REPLY_JOB:
				return this.autoReply(job as Job<AiReplyJobData>);
			default:
				this.logger.warn(`Unknown job name: ${job.name}`);
				return undefined;
		}
	}

	private async autoReply(job: Job<AiReplyJobData>) {
		this.logger.log(
			`AI reply job received: message ${job.data.messageId} in conversation ${job.data.conversationId} (org ${job.data.organizationId}) — logic lands in the next step`,
		);
	}
}
