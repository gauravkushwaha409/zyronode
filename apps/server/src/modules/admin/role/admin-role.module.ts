import { Module } from "@nestjs/common";
import { AdminCommonModule } from "@/modules/admin/common/admin-common.module";
import { AuthModule } from "@/modules/auth/auth.module";
import { AdminRoleController } from "./admin-role.controller";
import { AdminRoleService } from "./admin-role.service";

@Module({
	imports: [AuthModule, AdminCommonModule],
	controllers: [AdminRoleController],
	providers: [AdminRoleService],
})
export class AdminRoleModule {}
