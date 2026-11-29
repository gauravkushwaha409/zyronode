import { Module } from "@nestjs/common";
import { AuthModule } from "../../auth/auth.module";
import { AdminCommonModule } from "../common/admin-common.module";
import { AdminRoleController } from "./admin-role.controller";
import { AdminRoleService } from "./admin-role.service";

@Module({
	imports: [AuthModule, AdminCommonModule],
	controllers: [AdminRoleController],
	providers: [AdminRoleService],
})
export class AdminRoleModule {}
