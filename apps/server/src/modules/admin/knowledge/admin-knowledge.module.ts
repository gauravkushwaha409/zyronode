import { Module } from "@nestjs/common";
import { AuthModule } from "../../auth/auth.module";
import { KnowledgeModule } from "../../knowledge/knowledge.module";
import { AdminKnowledgeController } from "./admin-knowledge.controller";
import { AdminKnowledgeService } from "./admin-knowledge.service";

@Module({
	imports: [AuthModule, KnowledgeModule],
	controllers: [AdminKnowledgeController],
	providers: [AdminKnowledgeService],
})
export class AdminKnowledgeModule {}
