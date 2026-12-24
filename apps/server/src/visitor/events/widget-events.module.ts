import { Module } from "@nestjs/common";
import { SseModule } from "../../infrastructure/sse/sse.module";
import { WebsocketModule } from "../../infrastructure/websocket/websocket.module";
import { NotificationsModule } from "../../notifications/notifications.module";
import { WidgetEventsPublisher } from "./widget-events.publisher";

/**
 * Leaf module — owns the centralized visitor/widget realtime publisher.
 * Imports SseModule + WebsocketModule (mirrors SSE/WS symmetry) — no
 * dependency on Conversation/Message/Visitor services, so MessageModule,
 * InboxModule, VisitorModule can all import this without circularity.
 */
@Module({
	imports: [WebsocketModule, SseModule, NotificationsModule],
	providers: [WidgetEventsPublisher],
	exports: [WidgetEventsPublisher],
})
export class WidgetEventsModule {}
