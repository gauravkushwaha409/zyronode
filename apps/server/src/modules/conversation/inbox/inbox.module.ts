import { Module } from "@nestjs/common";
import { AppJwtModule } from "../../../infrastructure/jwt/app-jwt.module";
import { SseModule } from "../../../infrastructure/sse/sse.module";
import { ConversationCacheModule } from "../../../shared/conversation-cache/conversation-cache.module";
import { WidgetEventsModule } from "../../../shared/widget-events/widget-events.module";
import { MessageModule } from "../message/message.module";
import { InboxController } from "./controllers/inbox.controller";
import { InternalNotesController } from "./controllers/internal-notes.controller";
import { AgentVisitorsGateway } from "./gateways/agent-visitors.gateway";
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
