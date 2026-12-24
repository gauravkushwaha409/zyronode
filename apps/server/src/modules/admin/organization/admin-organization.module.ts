import { Module } from "@nestjs/common";
import { AuthModule } from "../../auth/auth.module";
import { AdminCommonModule } from "../common/admin-common.module";
import { AdminOrganizationController } from "./admin-organization.controller";
import { AdminOrganizationService } from "./admin-organization.service";

@Module({
	imports: [AuthModule, AdminCommonModule],
	controllers: [AdminOrganizationController],
	providers: [AdminOrganizationService],
})
export class AdminOrganizationModule {}
