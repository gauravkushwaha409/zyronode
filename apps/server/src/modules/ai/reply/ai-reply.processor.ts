import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Injectable, Logger } from "@nestjs/common";
import type { Job } from "bullmq";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { AiBehaviorService } from "@/modules/ai/behavior/ai-behavior.service";
import { AI_HANDOFF_COPY } from "@/modules/ai/knowledge/constants/knowledge.constants";
import { KnowledgeRagService } from "@/modules/ai/knowledge/knowledge-rag.service";
import { ConversationCacheService } from "@/shared/conversation-cache/conversation-cache.service";
import { WidgetEventsPublisher } from "@/shared/widget-events/widget-events.publisher";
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
 * the org's participation mode is AI_FIRST, this worker answers from the
 * knowledge base (or hands off politely when the KB has nothing relevant)
 * and posts the reply as an AI message.
 *
 * Writes the AI message directly via Prisma instead of going through
 * MessageService, so MessageModule can own a producer-side queue client
 * without a circular dependency. The staleness guard doubles as an
 * idempotency guard: a retry after a partial success sees the AI message as
 * the newest one and skips, so no duplicate replies are ever posted.
 */
@Processor(AI_REPLY_QUEUE_NAME)
@Injectable()
export class AiReplyProcessor extends WorkerHost {
	private readonly logger = new Logger(AiReplyProcessor.name);

	constructor(
		private readonly prisma: PrismaService,
		private readonly aiBehaviorService: AiBehaviorService,
		private readonly knowledgeRagService: KnowledgeRagService,
		private readonly conversationCache: ConversationCacheService,
		private readonly widgetEvents: WidgetEventsPublisher,
	) {
		super();
	}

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
		const { conversationId, messageId, organizationId } = job.data;

		// 1. The master toggle overrides everything; participation mode then
		// decides whether AI answers at all.
		const settings =
			await this.aiBehaviorService.getEffectiveSettings(organizationId);
		if (!settings.masterEnabled) {
			this.logger.log(
				`AI reply skipped: master AI toggle is off for org ${organizationId}`,
			);
			return;
		}
		if (settings.participationMode === "OFF") {
			this.logger.log(`AI reply skipped: AI is off for org ${organizationId}`);
			return;
		}
		if (settings.participationMode === "HUMAN_FIRST") {
			// Time-based wait-and-fallback is designed but not wired yet.
			this.logger.log(
				`AI reply skipped: org ${organizationId} is HUMAN_FIRST (wait logic lands in phase 2)`,
			);
			return;
		}

		// 2. Staleness guard: only answer while the triggering message is
		// still the newest one. Dedupes rapid-fire visitor messages, skips
		// when an agent already replied, and makes retries idempotent.
		const trigger = await this.prisma.message.findUnique({
			where: { id: messageId },
		});
		if (!trigger) {
			this.logger.warn(`AI reply skipped: message ${messageId} not found`);
			return;
		}
		const latest = await this.prisma.message.findFirst({
			where: { conversationId },
			orderBy: { createdAt: "desc" },
		});
		if (latest?.id !== trigger.id) {
			this.logger.log(
				`AI reply skipped: newer message in conversation ${conversationId}`,
			);
			return;
		}

		// 3. Greeting first: if this is the visitor's first message in the
		// conversation and the org has a greeting configured, send it instead
		// of going to the knowledge base.
		const otherMessages = await this.prisma.message.count({
			where: { conversationId, id: { not: messageId } },
		});
		if (
			otherMessages === 0 &&
			settings.greetingEnabled &&
			settings.greetingText
		) {
			const reply = settings.greetingText;

			// 4. Save the AI message, then mirror MessageService.create's inbox
			// freshness handling (bump updatedAt + drop the cached detail).
			const message = await this.prisma.message.create({
				data: {
					conversationId,
					senderType: "AI",
					messageType: "TEXT",
					content: reply,
				},
				include: {
					replyTo: {
						select: {
							id: true,
							content: true,
							senderType: true,
							senderId: true,
						},
					},
				},
			});
			await this.prisma.conversation.update({
				where: { id: conversationId },
				data: { updatedAt: new Date() },
			});
			await this.conversationCache.deleteDetail(organizationId, conversationId);

			// 5. Broadcast so widget + inbox update live.
			await this.widgetEvents.messageCreated({
				conversationId,
				message,
				organizationId,
			});

			this.logger.log(
				`Greeting posted: message ${message.id} in conversation ${conversationId}`,
			);
			return;
		}

		// 3. Answer from the knowledge base; hand off politely when the KB
		// has nothing relevant. RAG errors propagate so BullMQ retries.
		const { answer, sources } = await this.knowledgeRagService.answerQuestion(
			trigger.content,
			organizationId,
			"VISITOR",
		);
		const fromKnowledgeBase = sources.length > 0;
		const reply = fromKnowledgeBase ? answer : AI_HANDOFF_COPY;

		// 4. Save the AI message, then mirror MessageService.create's inbox
		// freshness handling (bump updatedAt + drop the cached detail).
		const message = await this.prisma.message.create({
			data: {
				conversationId,
				senderType: "AI",
				messageType: "TEXT",
				content: reply,
			},
			include: {
				replyTo: {
					select: {
						id: true,
						content: true,
						senderType: true,
						senderId: true,
					},
				},
			},
		});
		await this.prisma.conversation.update({
			where: { id: conversationId },
			data: { updatedAt: new Date() },
		});
		await this.conversationCache.deleteDetail(organizationId, conversationId);

		// 5. Broadcast so widget + inbox update live.
		await this.widgetEvents.messageCreated({
			conversationId,
			message,
			organizationId,
		});

		this.logger.log(
			`AI reply posted: message ${message.id} (${fromKnowledgeBase ? "knowledge base" : "handoff"}) in conversation ${conversationId}`,
		);
	}
}
