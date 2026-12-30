import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { OrganizationAccessModule } from "../../common/organization-access/organization-access.module";
import { EncryptionModule } from "../../infrastructure/encryption/encryption.module";
import { ConversationCacheModule } from "../../shared/conversation-cache/conversation-cache.module";
import { ChannelsController } from "./channels.controller";
import { ChannelsService } from "./channels.service";
import { FacebookController } from "./facebook/facebook.controller";
import { FacebookGraphClient } from "./facebook/facebook-graph.client";
import { FacebookLoginService } from "./facebook/facebook-login.service";
import { MessengerImportProcessor } from "./facebook/messenger-import.processor";
import {
	MESSENGER_IMPORT_QUEUE,
	MessengerImportService,
} from "./facebook/messenger-import.service";
import { MessengerReplyService } from "./facebook/messenger-reply.service";

/** Accounts on other chat platforms, such as Facebook Pages. */
@Module({
	imports: [
		OrganizationAccessModule,
		EncryptionModule,
		ConversationCacheModule,
		BullModule.registerQueue({ name: MESSENGER_IMPORT_QUEUE }),
	],
	controllers: [ChannelsController, FacebookController],
	providers: [
		ChannelsService,
		FacebookGraphClient,
		FacebookLoginService,
		MessengerImportService,
		MessengerImportProcessor,
		MessengerReplyService,
	],
	exports: [MessengerReplyService],
})
export class ChannelsModule {}
