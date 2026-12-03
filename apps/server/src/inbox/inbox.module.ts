import { Module } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import { authConfig } from "../config";
import { MessageModule } from "../message/message.module";
import { SseModule } from "../sse/sse.module";
import { WidgetEventsModule } from "../visitor/events/widget-events.module";
import { AgentVisitorsGateway } from "./agent-visitors.gateway";
import { ConversationRepository } from "./conversation.repository";
import { ConversationService } from "./conversation.service";
import { ConversationCacheModule } from "./conversation-cache.module";
import { ConversationReadService } from "./conversation-read.service";
import { InboxController } from "./inbox.controller";
import { InboxGateway } from "./inbox.gateway";
import { InboxService } from "./inbox.service";
import { InboxSsePublisher } from "./inbox-sse.publisher";
import { InternalNotesController } from "./internal-notes.controller";
import { InternalNotesService } from "./internal-notes.service";

@Module({
	imports: [
		JwtModule.registerAsync({
			inject: [authConfig.KEY],
			useFactory: (auth: ConfigType<typeof authConfig>) => ({
				secret: auth.jwtSecret,
			}),
		}),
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
