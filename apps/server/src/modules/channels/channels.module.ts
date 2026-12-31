import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { OrganizationAccessModule } from "@/common/organization-access/organization-access.module";
import { EncryptionModule } from "@/infrastructure/encryption/encryption.module";
import { ConversationCacheModule } from "@/shared/conversation-cache/conversation-cache.module";
import { WidgetEventsModule } from "@/shared/widget-events/widget-events.module";
import { ChannelsController } from "./channels.controller";
import { ChannelsService } from "./channels.service";
import { MESSENGER_IMPORT_QUEUE } from "./facebook/constants/messenger-import.constants";
import { MESSENGER_WEBHOOK_QUEUE } from "./facebook/constants/messenger-webhook.constants";
import { FacebookController } from "./facebook/controllers/facebook.controller";
import { MessengerWebhookController } from "./facebook/controllers/messenger-webhook.controller";
import { MessengerImportProcessor } from "./facebook/processors/messenger-import.processor";
import { MessengerWebhookProcessor } from "./facebook/processors/messenger-webhook.processor";
import { FacebookGraphClient } from "./facebook/services/facebook-graph.client";
import { FacebookLoginService } from "./facebook/services/facebook-login.service";
import { MessengerChatService } from "./facebook/services/messenger-chat.service";
import { MessengerImportService } from "./facebook/services/messenger-import.service";
import { MessengerReplyService } from "./facebook/services/messenger-reply.service";
import { MessengerSubscriptionService } from "./facebook/services/messenger-subscription.service";
import { MessengerWebhookService } from "./facebook/services/messenger-webhook.service";

/** Accounts on other chat platforms, such as Facebook Pages. */
@Module({
	imports: [
		OrganizationAccessModule,
		EncryptionModule,
		ConversationCacheModule,
		WidgetEventsModule,
		BullModule.registerQueue(
			{ name: MESSENGER_IMPORT_QUEUE },
			{ name: MESSENGER_WEBHOOK_QUEUE },
		),
	],
	controllers: [
		ChannelsController,
		FacebookController,
		MessengerWebhookController,
	],
	providers: [
		ChannelsService,
		FacebookGraphClient,
		FacebookLoginService,
		MessengerChatService,
		MessengerSubscriptionService,
		MessengerImportService,
		MessengerImportProcessor,
		MessengerReplyService,
		MessengerWebhookService,
		MessengerWebhookProcessor,
	],
	exports: [MessengerReplyService],
})
export class ChannelsModule {}
