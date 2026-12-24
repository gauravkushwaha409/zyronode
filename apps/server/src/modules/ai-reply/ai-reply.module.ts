import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { AiBehaviorModule } from "../../shared/ai-behavior/ai-behavior.module";
import { ConversationCacheModule } from "../../shared/conversation-cache/conversation-cache.module";
import { WidgetEventsModule } from "../../shared/widget-events/widget-events.module";
import { KnowledgeModule } from "../knowledge/knowledge.module";
import { AiReplyProcessor } from "./ai-reply.processor";
import { AI_REPLY_QUEUE_NAME } from "./constants/ai-reply.constants";

@Module({
	imports: [
		BullModule.registerQueue({ name: AI_REPLY_QUEUE_NAME }),
		// Settings (participation mode) for the runtime decision.
		AiBehaviorModule,
		// Knowledge base RAG for generating the reply.
		KnowledgeModule,
		// SSE publisher so the widget/inbox see the AI message live.
		WidgetEventsModule,
		// Inbox detail cache invalidation after posting the AI message
		// (mirrors what MessageService.create does).
		ConversationCacheModule,
	],
	providers: [AiReplyProcessor],
})
export class AiReplyModule {}
