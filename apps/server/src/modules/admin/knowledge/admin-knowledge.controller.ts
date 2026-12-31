import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import {
	ApiBearerAuth,
	ApiOperation,
	ApiResponse,
	ApiTags,
} from "@nestjs/swagger";
import { AdminJwtAuthGuard } from "@/modules/auth/gaurds/admin-jwt-auth.guard";
import { PlatformAdminGuard } from "@/modules/auth/gaurds/platform-admin.guard";
import { AdminKnowledgeService } from "./admin-knowledge.service";
import { ListAdminKnowledgeFilesDto } from "./dto/list-admin-knowledge-files.dto";

@ApiTags("Admin")
@ApiBearerAuth()
@UseGuards(AdminJwtAuthGuard, PlatformAdminGuard)
@Controller("admin/knowledge")
export class AdminKnowledgeController {
	constructor(private readonly adminKnowledgeService: AdminKnowledgeService) {}

	@Get("files")
	@ApiOperation({
		summary: "List knowledge files across organizations with chunk counts",
	})
	@ApiResponse({ status: 200, description: "Knowledge files returned" })
	listFiles(@Query() query: ListAdminKnowledgeFilesDto) {
		return this.adminKnowledgeService.listFiles(query);
	}
}
