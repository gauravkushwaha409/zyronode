import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { StorageModule } from "../../infrastructure/storage/storage.module";
import { AiBehaviorModule } from "../../shared/ai-behavior/ai-behavior.module";
import { AiModule } from "../ai/ai.module";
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
