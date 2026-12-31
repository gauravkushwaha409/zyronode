import { Module } from "@nestjs/common";
import { KnowledgeModule } from "@/modules/ai/knowledge/knowledge.module";
import { AuthModule } from "@/modules/auth/auth.module";
import { AdminKnowledgeController } from "./admin-knowledge.controller";
import { AdminKnowledgeService } from "./admin-knowledge.service";

@Module({
	imports: [AuthModule, KnowledgeModule],
	controllers: [AdminKnowledgeController],
	providers: [AdminKnowledgeService],
})
export class AdminKnowledgeModule {}
