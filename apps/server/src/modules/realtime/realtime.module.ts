import { Module } from "@nestjs/common";
import { SseModule } from "../../infrastructure/sse/sse.module";
import { SseController } from "./sse.controller";

/** HTTP endpoints that open SSE streams for agents and visitors. */
@Module({
	imports: [SseModule],
	controllers: [SseController],
})
export class RealtimeModule {}
