import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { StorageModule } from "@/infrastructure/storage/storage.module";
import { AiBehaviorModule } from "@/modules/ai/behavior/ai-behavior.module";
import { LlmModule } from "@/modules/ai/llm/llm.module";
import { KNOWLEDGE_QUEUE_NAME } from "./constants/knowledge.constants";
import { KnowledgeController } from "./controller";
import { KnowledgeProcessor } from "./knowledge.processor";
import { KnowledgeRagService } from "./knowledge-rag.service";
import { LangChainService } from "./langchain.service";
import { KnowledgeRepository } from "./repository";
import { KnowledgeService } from "./service";

@Module({
	imports: [
		BullModule.registerQueue({ name: KNOWLEDGE_QUEUE_NAME }),
		StorageModule,
		LlmModule,
		AiBehaviorModule,
	],
	controllers: [KnowledgeController],
	providers: [
		KnowledgeRepository,
		KnowledgeService,
		KnowledgeProcessor,
		KnowledgeRagService,
		LangChainService,
	],
	exports: [
		KnowledgeService,
		KnowledgeRepository,
		LangChainService,
		KnowledgeRagService,
	],
})
export class KnowledgeModule {}
