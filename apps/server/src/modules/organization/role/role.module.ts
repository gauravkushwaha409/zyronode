import { Module } from "@nestjs/common";
import { SseModule } from "../../../infrastructure/sse/sse.module";
import { PermissionController } from "./permission.controller";
import { RoleController } from "./role.controller";
import { RoleService } from "./role.service";

@Module({
	imports: [SseModule],
	controllers: [RoleController, PermissionController],
	providers: [RoleService],
})
export class RoleModule {}
