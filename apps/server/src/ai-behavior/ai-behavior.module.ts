import { Module } from "@nestjs/common";
import { AiBehaviorController } from "./ai-behavior.controller";
import { AiBehaviorService } from "./ai-behavior.service";

@Module({
	controllers: [AiBehaviorController],
	providers: [AiBehaviorService],
	// Exported so the AI runtime (conversation flow) can read org settings later.
	exports: [AiBehaviorService],
})
export class AiBehaviorModule {}
