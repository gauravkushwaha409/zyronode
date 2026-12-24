import { Module } from "@nestjs/common";
import { AiBehaviorModule } from "../../shared/ai-behavior/ai-behavior.module";
import { AiController } from "./ai.controller";
import { AiService } from "./ai.service";
import { OpenRouterClient } from "./openrouter.client";

@Module({
	imports: [AiBehaviorModule],
	controllers: [AiController],
	providers: [AiService, OpenRouterClient],
	exports: [OpenRouterClient],
})
export class AiModule {}
