import { Module } from "@nestjs/common";
import { AppJwtModule } from "../../infrastructure/jwt/app-jwt.module";
import { NotificationsModule } from "../../shared/notifications/notifications.module";
import { WidgetEventsModule } from "../../shared/widget-events/widget-events.module";
import { MessageModule } from "../conversation/message/message.module";
import { CallsController } from "./calls.controller";
import { CallsGateway } from "./calls.gateway";
import { CallsService } from "./calls.service";
import { TurnService } from "./turn.service";

@Module({
	imports: [
		AppJwtModule,
		MessageModule,
		WidgetEventsModule,
		NotificationsModule,
	],
	controllers: [CallsController],
	providers: [CallsGateway, CallsService, TurnService],
	exports: [CallsService, TurnService],
})
export class CallsModule {}
