// apps/server/src/modules/auth/auth.module.ts
import { Module } from "@nestjs/common";
import { PassportModule } from "@nestjs/passport";
import { EmailVerifiedGuard } from "@/common/gaurds/email-verified.guard";
import { OnboardingGuard } from "@/common/gaurds/onboarding.guard";
import { EmailModule } from "@/infrastructure/email/email.module";
import { AppJwtModule } from "@/infrastructure/jwt/app-jwt.module";
import { OtpModule } from "@/shared/otp/otp.module";
import { UserCacheModule } from "@/shared/user-cache/user-cache.module";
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
		AppJwtModule,
		OtpModule,
		EmailModule,
		UserCacheModule,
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
