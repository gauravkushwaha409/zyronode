// apps/backend/src/auth/auth.module.ts
import { Module } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import { PassportModule } from "@nestjs/passport";
import { EmailVerifiedGuard } from "../common/gaurds/email-verified.guard";
import { OnboardingGuard } from "../common/gaurds/onboarding.guard";
import { authConfig } from "../config";
import { EmailModule } from "../email/email.module";
import { OtpModule } from "../otp/otp.module";
import { AdminAuthController } from "./admin-auth.controller";
import { AdminAuthService } from "./admin-auth.service";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { AdminJwtAuthGuard } from "./gaurds/admin-jwt-auth.guard";
import { PlatformAdminGuard } from "./gaurds/platform-admin.guard";
import { AuthJwtService } from "./jwt.service";
import { AdminJwtStrategy } from "./strategies/admin-jwt.strategy";
import { GoogleStrategy } from "./strategies/google.strategy";
import { JwtStrategy } from "./strategies/jwt.strategy";

@Module({
	imports: [
		PassportModule.register({ defaultStrategy: "jwt", session: false }),
		JwtModule.registerAsync({
			inject: [authConfig.KEY],
			useFactory: (auth: ConfigType<typeof authConfig>) => ({
				secret: auth.jwtSecret,
			}),
		}),
		OtpModule,
		EmailModule,
	],
	controllers: [AuthController, AdminAuthController],
	providers: [
		AuthService,
		AdminAuthService,
		AuthJwtService,
		JwtStrategy,
		AdminJwtStrategy,
		AdminJwtAuthGuard,
		PlatformAdminGuard,
		GoogleStrategy,
		OnboardingGuard,
		EmailVerifiedGuard,
	],
	exports: [
		OnboardingGuard,
		EmailVerifiedGuard,
		AdminJwtAuthGuard,
		PlatformAdminGuard,
		PassportModule,
	],
})
export class AuthModule {}
