import { Module } from "@nestjs/common";
import { OrganizationAccessModule } from "../../common/organization-access/organization-access.module";
import { SseModule } from "../../infrastructure/sse/sse.module";
import { SseController } from "./sse.controller";

/** HTTP endpoints that open SSE streams for agents and visitors. */
@Module({
	imports: [SseModule, OrganizationAccessModule],
	controllers: [SseController],
})
export class RealtimeModule {}
