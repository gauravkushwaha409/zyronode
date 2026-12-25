import { Module } from "@nestjs/common";
import { AppJwtModule } from "../../../infrastructure/jwt/app-jwt.module";
import { SseModule } from "../../../infrastructure/sse/sse.module";
import { ConversationCacheModule } from "../../../shared/conversation-cache/conversation-cache.module";
import { WidgetEventsModule } from "../../../shared/widget-events/widget-events.module";
import { MessageModule } from "../message/message.module";
import { AgentVisitorsGateway } from "./agent-visitors.gateway";
import { ConversationRepository } from "./conversation.repository";
import { ConversationService } from "./conversation.service";
import { ConversationReadService } from "./conversation-read.service";
import { InboxController } from "./inbox.controller";
import { InboxGateway } from "./inbox.gateway";
import { InboxService } from "./inbox.service";
import { InboxSsePublisher } from "./inbox-sse.publisher";
import { InternalNotesController } from "./internal-notes.controller";
import { InternalNotesService } from "./internal-notes.service";

@Module({
	imports: [
		AppJwtModule,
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
		AgentVisitorsGateway,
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
