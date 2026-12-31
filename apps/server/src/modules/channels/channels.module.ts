import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { OrganizationAccessModule } from "../../common/organization-access/organization-access.module";
import { EncryptionModule } from "../../infrastructure/encryption/encryption.module";
import { ConversationCacheModule } from "../../shared/conversation-cache/conversation-cache.module";
import { WidgetEventsModule } from "../../shared/widget-events/widget-events.module";
import { ChannelsController } from "./channels.controller";
import { ChannelsService } from "./channels.service";
import { FacebookController } from "./facebook/facebook.controller";
import { FacebookGraphClient } from "./facebook/facebook-graph.client";
import { FacebookLoginService } from "./facebook/facebook-login.service";
import { MessengerChatService } from "./facebook/messenger-chat.service";
import { MessengerImportProcessor } from "./facebook/messenger-import.processor";
import {
	MESSENGER_IMPORT_QUEUE,
	MessengerImportService,
} from "./facebook/messenger-import.service";
import { MessengerReplyService } from "./facebook/messenger-reply.service";
import { MessengerSubscriptionService } from "./facebook/messenger-subscription.service";
import { MessengerWebhookController } from "./facebook/messenger-webhook.controller";
import { MessengerWebhookProcessor } from "./facebook/messenger-webhook.processor";
import {
	MESSENGER_WEBHOOK_QUEUE,
	MessengerWebhookService,
} from "./facebook/messenger-webhook.service";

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
