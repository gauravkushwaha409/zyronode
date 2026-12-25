import { Module } from "@nestjs/common";
import { SseModule } from "../../infrastructure/sse/sse.module";
import { NotificationsModule } from "../../shared/notifications/notifications.module";
import { WidgetEventsModule } from "../../shared/widget-events/widget-events.module";
import { CallsModule } from "../calls/calls.module";
import { InboxModule } from "../conversation/inbox/inbox.module";
import { MessageModule } from "../conversation/message/message.module";
import { VisitorController } from "./visitor.controller";
import { VisitorGateway } from "./visitor.gateway";
import { VisitorService } from "./visitor.service";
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
	providers: [VisitorService, VisitorGateway],
	exports: [VisitorService],
})
export class VisitorModule {}
