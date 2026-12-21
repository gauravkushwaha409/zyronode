import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { AiBehaviorModule } from "../ai-behavior/ai-behavior.module";
import { KnowledgeModule } from "../knowledge/knowledge.module";
import { WidgetEventsModule } from "../visitor/events/widget-events.module";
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
	],
	providers: [AiReplyProcessor],
	// MessageModule imports this module for @InjectQueue(AI_REPLY_QUEUE_NAME).
	exports: [AiReplyProcessor],
})
export class AiReplyModule {}
