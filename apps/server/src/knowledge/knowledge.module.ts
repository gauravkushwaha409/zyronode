import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { StorageModule } from "../storage/storage.module";
import { KNOWLEDGE_QUEUE_NAME } from "./constants/knowledge.constants";
import { KnowledgeController } from "./knowledge.controller";
import { KnowledgeProcessor } from "./knowledge.processor";
import { KnowledgeRepository } from "./knowledge.repository";
import { KnowledgeService } from "./knowledge.service";
import { LangChainService } from "./langchain.service";

@Module({
	imports: [
		BullModule.registerQueue({ name: KNOWLEDGE_QUEUE_NAME }),
		StorageModule,
	],
	controllers: [KnowledgeController],
	providers: [KnowledgeRepository, KnowledgeService, KnowledgeProcessor, LangChainService],
	exports: [KnowledgeService, LangChainService],
})
export class KnowledgeModule {}