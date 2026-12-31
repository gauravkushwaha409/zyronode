import { Module } from "@nestjs/common";
import { AdminCommonModule } from "@/modules/admin/common/admin-common.module";
import { AuthModule } from "@/modules/auth/auth.module";
import { AdminPlanController } from "./admin-plan.controller";
import { AdminPlanService } from "./admin-plan.service";

@Module({
	imports: [AuthModule, AdminCommonModule],
	controllers: [AdminPlanController],
	providers: [AdminPlanService],
})
export class AdminPlanModule {}
