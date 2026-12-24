import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { createObserveModule } from "@nestjs/observe";
import { AdminModule } from "./admin/admin.module";
import { AiModule } from "./ai/ai.module";
import { AiBehaviorModule } from "./ai-behavior/ai-behavior.module";
import { AiReplyModule } from "./ai-reply/ai-reply.module";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { AuthModule } from "./auth/auth.module";
import { BillingModule } from "./billing/billing.module";
import { CallsModule } from "./calls/calls.module";
import { configNamespaces, validateEnv } from "./config";
import { normalizeSecret } from "./config/env.util";
import { InboxModule } from "./inbox/inbox.module";
import { PrismaModule } from "./infrastructure/prisma/prisma.module";
import { QueueModule } from "./infrastructure/queue/queue.module";
import { RedisModule } from "./infrastructure/redis/redis.module";
import { WebsocketModule } from "./infrastructure/websocket/websocket.module";
import { KnowledgeModule } from "./knowledge/knowledge.module";
import { MessageModule } from "./message/message.module";
import { RealtimeModule } from "./modules/realtime/realtime.module";
import { UploadsModule } from "./modules/uploads/uploads.module";
import { NotificationsModule } from "./notifications/notifications.module";
import { OrganizationModule } from "./organization/organization.module";
import { OtpModule } from "./otp/otp.module";
import { RoleModule } from "./role/role.module";
import { TeamModule } from "./team/team.module";
import { TeamInvitationModule } from "./team-invitation/team-invitation.module";
import { VisitorModule } from "./visitor/visitor.module";

export const { ObserveModule, ObserveInstrument } = createObserveModule();

// Read at import time (before DI exists): the module list depends on it.
const observeAppKey = normalizeSecret(process.env.OBSERVE_APP_KEY);
const observeAppSecret = normalizeSecret(process.env.OBSERVE_APP_SECRET);

const hasObserveCreds = !!observeAppKey && !!observeAppSecret;
@Module({
	imports: [
		ConfigModule.forRoot({
			isGlobal: true,
			ignoreEnvFile: true,
			validate: validateEnv,
			load: configNamespaces,
		}),
		WebsocketModule,
		PrismaModule,
		RedisModule,
		QueueModule,
		AuthModule,
		AdminModule,
		AiModule,
		AiBehaviorModule,
		AiReplyModule,
		CallsModule,
		BillingModule,
		OrganizationModule,
		NotificationsModule,
		OtpModule,
		MessageModule,
		InboxModule,
		KnowledgeModule,
		RoleModule,
		RealtimeModule,
		UploadsModule,
		TeamModule,
		TeamInvitationModule,
		VisitorModule,
		...(hasObserveCreds
			? [
					ObserveModule.forRoot({
						appKey: observeAppKey as string,
						appSecret: observeAppSecret as string,
						serviceId: "zyronode-server",
					}),
				]
			: []),
	],
	controllers: [AppController],
	providers: [AppService],
})
export class AppModule {}
