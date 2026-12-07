import { Module } from "@nestjs/common";
import { AuthModule } from "../../auth/auth.module";
import { AdminCommonModule } from "../common/admin-common.module";
import { AdminPlanController } from "./admin-plan.controller";
import { AdminPlanService } from "./admin-plan.service";

@Module({
	imports: [AuthModule, AdminCommonModule],
	controllers: [AdminPlanController],
	providers: [AdminPlanService],
})
export class AdminPlanModule {}
