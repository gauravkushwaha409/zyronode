import { Module } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import { authConfig } from "../config";
import { MessageModule } from "../message/message.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { WidgetEventsModule } from "../visitor/events/widget-events.module";
import { CallsController } from "./calls.controller";
import { CallsGateway } from "./calls.gateway";
import { CallsService } from "./calls.service";
import { TurnService } from "./turn.service";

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
		NotificationsModule,
	],
	controllers: [CallsController],
	providers: [CallsGateway, CallsService, TurnService],
	exports: [CallsService, TurnService],
})
export class CallsModule {}
