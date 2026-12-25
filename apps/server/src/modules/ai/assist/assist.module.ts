import { Module } from "@nestjs/common";
import { AiBehaviorModule } from "../behavior/ai-behavior.module";
import { LlmModule } from "../llm/llm.module";
import { AiController } from "./ai.controller";
import { AiService } from "./ai.service";

/** Writing help for agents: rewrite a draft, suggest the next reply. */
@Module({
	imports: [AiBehaviorModule, LlmModule],
	controllers: [AiController],
	providers: [AiService],
})
export class AssistModule {}
