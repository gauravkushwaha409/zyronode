import { Module } from "@nestjs/common";
import { AdminCommonModule } from "@/modules/admin/common/admin-common.module";
import { AuthModule } from "@/modules/auth/auth.module";
import { UserCacheModule } from "@/shared/user-cache/user-cache.module";
import { AdminOrganizationController } from "./admin-organization.controller";
import { AdminOrganizationService } from "./admin-organization.service";

@Module({
	imports: [AuthModule, AdminCommonModule, UserCacheModule],
	controllers: [AdminOrganizationController],
	providers: [AdminOrganizationService],
})
export class AdminOrganizationModule {}
