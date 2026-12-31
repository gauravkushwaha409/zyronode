import { Module } from "@nestjs/common";
import { AuthModule } from "@/modules/auth/auth.module";
import { UserCacheModule } from "@/shared/user-cache/user-cache.module";
import { AdminUserController } from "./admin-user.controller";
import { AdminUserService } from "./admin-user.service";

@Module({
	imports: [AuthModule, UserCacheModule],
	controllers: [AdminUserController],
	providers: [AdminUserService],
})
export class AdminUserModule {}
