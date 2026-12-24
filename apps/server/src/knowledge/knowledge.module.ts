import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { AiModule } from "../ai/ai.module";
import { AiBehaviorModule } from "../ai-behavior/ai-behavior.module";
import { StorageModule } from "../storage/storage.module";
import { KNOWLEDGE_QUEUE_NAME } from "./constants/knowledge.constants";
import { KnowledgeController } from "./knowledge.controller";
import { KnowledgeProcessor } from "./knowledge.processor";
import { KnowledgeRepository } from "./knowledge.repository";
import { KnowledgeService } from "./knowledge.service";
import { KnowledgeRagService } from "./knowledge-rag.service";
import { LangChainService } from "./langchain.service";

@Module({
	imports: [
		BullModule.registerQueue({ name: KNOWLEDGE_QUEUE_NAME }),
		StorageModule,
		AiModule,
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
