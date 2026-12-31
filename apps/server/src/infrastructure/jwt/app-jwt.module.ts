import { Module } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import { authConfig } from "@/config";
import { UserSessionService } from "./user-session.service";

/** JwtService signed with the app secret, for any module that issues or verifies tokens. */
@Module({
	imports: [
		JwtModule.registerAsync({
			inject: [authConfig.KEY],
			useFactory: (auth: ConfigType<typeof authConfig>) => ({
				secret: auth.jwtSecret,
			}),
		}),
	],
	providers: [UserSessionService],
	exports: [JwtModule, UserSessionService],
})
export class AppJwtModule {}
