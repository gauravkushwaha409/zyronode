import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { createObserveModule } from "@nestjs/observe";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { configNamespaces, validateEnv } from "./config";
import { normalizeSecret } from "./config/env.util";
import { PrismaModule } from "./infrastructure/prisma/prisma.module";
import { QueueModule } from "./infrastructure/queue/queue.module";
import { RedisModule } from "./infrastructure/redis/redis.module";
import { WebsocketModule } from "./infrastructure/websocket/websocket.module";
import { AdminModule } from "./modules/admin/admin.module";
import { AiModule } from "./modules/ai/ai.module";
import { AiReplyModule } from "./modules/ai-reply/ai-reply.module";
import { AuthModule } from "./modules/auth/auth.module";
import { BillingModule } from "./modules/billing/billing.module";
import { CallsModule } from "./modules/calls/calls.module";
import { InboxModule } from "./modules/inbox/inbox.module";
import { KnowledgeModule } from "./modules/knowledge/knowledge.module";
import { MessageModule } from "./modules/message/message.module";
import { OrganizationModule } from "./modules/organization/organization.module";
import { RealtimeModule } from "./modules/realtime/realtime.module";
import { RoleModule } from "./modules/role/role.module";
import { TeamModule } from "./modules/team/team.module";
import { TeamInvitationModule } from "./modules/team-invitation/team-invitation.module";
import { UploadsModule } from "./modules/uploads/uploads.module";
import { VisitorModule } from "./modules/visitor/visitor.module";
import { AiBehaviorModule } from "./shared/ai-behavior/ai-behavior.module";
import { NotificationsModule } from "./shared/notifications/notifications.module";
import { OtpModule } from "./shared/otp/otp.module";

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
