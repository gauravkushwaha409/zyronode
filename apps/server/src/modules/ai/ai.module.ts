import { Module } from "@nestjs/common";
import { AssistModule } from "./assist/assist.module";
import { AiBehaviorModule } from "./behavior/ai-behavior.module";
import { KnowledgeModule } from "./knowledge/knowledge.module";
import { AiReplyModule } from "./reply/ai-reply.module";

@Module({
	imports: [AssistModule, AiBehaviorModule, KnowledgeModule, AiReplyModule],
})
export class AiModule {}
