import { Module } from "@nestjs/common";
import { OrganizationAccessModule } from "@/common/organization-access/organization-access.module";
import { SseModule } from "@/infrastructure/sse/sse.module";
import { PermissionController } from "./permission.controller";
import { RoleController } from "./role.controller";
import { RoleService } from "./role.service";

@Module({
	imports: [OrganizationAccessModule, SseModule],
	controllers: [RoleController, PermissionController],
	providers: [RoleService],
})
export class RoleModule {}
