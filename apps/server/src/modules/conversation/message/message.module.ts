import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { ConversationCacheModule } from "../../../shared/conversation-cache/conversation-cache.module";
import { WidgetEventsModule } from "../../../shared/widget-events/widget-events.module";
import { AI_REPLY_QUEUE_NAME } from "../../ai/reply/constants/ai-reply.constants";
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
