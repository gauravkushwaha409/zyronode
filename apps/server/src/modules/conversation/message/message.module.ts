import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { OrganizationAccessModule } from "../../../common/organization-access/organization-access.module";
import { ConversationCacheModule } from "../../../shared/conversation-cache/conversation-cache.module";
import { WidgetEventsModule } from "../../../shared/widget-events/widget-events.module";
import { AI_REPLY_QUEUE_NAME } from "../../ai/reply/constants/ai-reply.constants";
import { ChannelsModule } from "../../channels/channels.module";
import { MessageController } from "./message.controller";
import { MessageService } from "./message.service";

@Module({
	imports: [
		WidgetEventsModule,
		ConversationCacheModule,
		OrganizationAccessModule,
		ChannelsModule,
		// Producer-side client for the AI auto-reply queue; the worker lives in
		// AiReplyModule (@Processor discovery attaches it there, not here).
		BullModule.registerQueue({ name: AI_REPLY_QUEUE_NAME }),
	],
	controllers: [MessageController],
	providers: [MessageService],
	exports: [MessageService],
})
export class MessageModule {}
