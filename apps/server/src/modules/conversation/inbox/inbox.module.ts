import { Module } from "@nestjs/common";
import { OrganizationAccessModule } from "../../../common/organization-access/organization-access.module";
import { AppJwtModule } from "../../../infrastructure/jwt/app-jwt.module";
import { SseModule } from "../../../infrastructure/sse/sse.module";
import { ConversationCacheModule } from "../../../shared/conversation-cache/conversation-cache.module";
import { WidgetEventsModule } from "../../../shared/widget-events/widget-events.module";
import { MessageModule } from "../message/message.module";
import { InboxController } from "./controllers/inbox.controller";
import { InternalNotesController } from "./controllers/internal-notes.controller";
import { InboxGateway } from "./gateways/inbox.gateway";
import { InboxSsePublisher } from "./publishers/inbox-sse.publisher";
import { ConversationRepository } from "./repositories/conversation.repository";
import { ConversationService } from "./services/conversation.service";
import { ConversationReadService } from "./services/conversation-read.service";
import { InboxService } from "./services/inbox.service";
import { InternalNotesService } from "./services/internal-notes.service";

@Module({
	imports: [
		AppJwtModule,
		OrganizationAccessModule,
		MessageModule,
		WidgetEventsModule,
		SseModule,
		ConversationCacheModule,
	],
	controllers: [InboxController, InternalNotesController],
	providers: [
		InboxService,
		ConversationService,
		ConversationRepository,
		ConversationReadService,
		InboxGateway,
		InboxSsePublisher,
		InternalNotesService,
	],
	exports: [
		ConversationService,
		ConversationReadService,
		InboxService,
		InboxSsePublisher,
		InternalNotesService,
	],
})
export class InboxModule {}
