import { Module } from "@nestjs/common";
import { EmailModule } from "@/infrastructure/email/email.module";
import { UserCacheModule } from "@/shared/user-cache/user-cache.module";
import { OtpController } from "./otp.controller";
import { OtpService } from "./otp.service";

@Module({
	imports: [EmailModule, UserCacheModule],
	controllers: [OtpController],
	providers: [OtpService],
	exports: [OtpService],
})
export class OtpModule {}
