import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { AI_REPLY_QUEUE_NAME } from "../ai-reply/constants/ai-reply.constants";
import { ConversationCacheModule } from "../inbox/conversation-cache.module";
import { WidgetEventsModule } from "../visitor/events/widget-events.module";
import { MessageController } from "./message.controller";
import { MessageService } from "./message.service";

@Module({
	imports: [
		WidgetEventsModule,
		ConversationCacheModule,
		// Producer-side client for the AI auto-reply queue; the worker lives in
		// AiReplyModule (@Processor discovery attaches it there, not here).
		BullModule.registerQueue({ name: AI_REPLY_QUEUE_NAME }),
	],
	controllers: [MessageController],
	providers: [MessageService],
	exports: [MessageService],
})
export class MessageModule {}
