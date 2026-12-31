import { Module } from "@nestjs/common";
import { SseModule } from "@/infrastructure/sse/sse.module";
import { CallsModule } from "@/modules/calls/calls.module";
import { InboxModule } from "@/modules/conversation/inbox/inbox.module";
import { MessageModule } from "@/modules/conversation/message/message.module";
import { NotificationsModule } from "@/shared/notifications/notifications.module";
import { WidgetEventsModule } from "@/shared/widget-events/widget-events.module";
import { VisitorController } from "./visitor.controller";
import { VisitorGateway } from "./visitor.gateway";
import { VisitorService } from "./visitor.service";
import { VisitorStatsCacheService } from "./visitor-stats-cache.service";
import { WidgetController } from "./widget.controller";

@Module({
	imports: [
		WidgetEventsModule,
		CallsModule,
		InboxModule,
		MessageModule,
		SseModule,
		NotificationsModule,
	],
	controllers: [VisitorController, WidgetController],
	providers: [VisitorService, VisitorStatsCacheService, VisitorGateway],
	exports: [VisitorService],
})
export class VisitorModule {}
