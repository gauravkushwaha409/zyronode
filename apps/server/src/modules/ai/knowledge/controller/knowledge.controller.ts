import {
	BadRequestException,
	Body,
	Controller,
	Delete,
	ForbiddenException,
	Get,
	Param,
	Patch,
	Post,
	Query,
	UploadedFile,
	UseGuards,
	UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import {
	ApiBearerAuth,
	ApiConsumes,
	ApiOperation,
	ApiParam,
	ApiResponse,
	ApiTags,
} from "@nestjs/swagger";
import { ActiveOrganizationId } from "@/common/decorator/param/active-organization.decorator";
import { CurrentUser } from "@/common/decorator/param/current-user.decorator";
import { JwtAuthGuard } from "@/common/gaurds/jwt-auth.guard";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { AiBehaviorService } from "@/modules/ai/behavior/ai-behavior.service";
import { FILES_PAGE_SIZE } from "@/modules/ai/knowledge/constants/knowledge.constants";
import { ListKnowledgeFilesDto } from "@/modules/ai/knowledge/dto/list-knowledge-files.dto";
import { UpdateKnowledgeFileDto } from "@/modules/ai/knowledge/dto/update-knowledge-file.dto";
import { KnowledgeRagService } from "@/modules/ai/knowledge/knowledge-rag.service";
import { KnowledgeService } from "@/modules/ai/knowledge/service";

@ApiTags("Knowledge Hub")
@Controller("knowledge")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class KnowledgeController {
	constructor(
		private readonly knowledgeService: KnowledgeService,
		private readonly knowledgeRagService: KnowledgeRagService,
		private readonly aiBehaviorService: AiBehaviorService,
		private readonly prisma: PrismaService,
	) {}

	/**
	 * Asserts that a user is a member of an organization.
	 */
	private async assertMembership(userId: string, organizationId: string) {
		if (!organizationId) {
			throw new BadRequestException(
				"No active organization. Switch to an organization first.",
			);
		}
		const membership = await this.prisma.organizationMember.findUnique({
			where: { userId_organizationId: { userId, organizationId } },
		});
		if (!membership) {
			throw new ForbiddenException("You are not a member of this organization");
		}
	}

	@Post("files")
	@UseInterceptors(FileInterceptor("file"))
	@ApiConsumes("multipart/form-data")
	@ApiOperation({ summary: "Upload a file to the knowledge base" })
	@ApiResponse({
		status: 201,
		description: "File uploaded and queued for processing",
	})
	async upload(
		@ActiveOrganizationId() organizationId: string,
		@UploadedFile() file: Express.Multer.File,
		@CurrentUser("id") userId: string,
	) {
		await this.assertMembership(userId, organizationId);
		if (!file) {
			throw new BadRequestException("No file provided");
		}
		return this.knowledgeService.upload({ organizationId, file });
	}

	@Get("files")
	@ApiOperation({ summary: "List knowledge files" })
	@ApiResponse({ status: 200, description: "Paginated list of files" })
	async list(
		@ActiveOrganizationId() organizationId: string,
		@Query() query: ListKnowledgeFilesDto,
		@CurrentUser("id") userId: string,
	) {
		await this.assertMembership(userId, organizationId);
		return this.knowledgeService.list({
			organizationId,
			q: query.q,
			state: query.state,
			page: query.page ?? 1,
			limit: query.limit ?? FILES_PAGE_SIZE,
		});
	}

	@Get("files/limits")
	@ApiOperation({ summary: "Get file upload limits" })
	@ApiResponse({ status: 200, description: "File limits" })
	async getLimits() {
		return this.knowledgeService.getFileLimits();
	}

	@Get("files/:id")
	@ApiOperation({ summary: "Get a single knowledge file" })
	@ApiParam({ name: "id", description: "File ID" })
	@ApiResponse({ status: 200, description: "File details" })
	async getFile(
		@Param("id") id: string,
		@ActiveOrganizationId() organizationId: string,
		@CurrentUser("id") userId: string,
	) {
		await this.assertMembership(userId, organizationId);
		return this.knowledgeService.getFile(id, organizationId);
	}

	@Patch("files/:id")
	@ApiOperation({ summary: "Update file visibility" })
	@ApiParam({ name: "id", description: "File ID" })
	@ApiResponse({ status: 200, description: "Updated file" })
	async updateVisibility(
		@Param("id") id: string,
		@Body() dto: UpdateKnowledgeFileDto,
		@ActiveOrganizationId() organizationId: string,
		@CurrentUser("id") userId: string,
	) {
		await this.assertMembership(userId, organizationId);
		return this.knowledgeService.updateVisibility(
			id,
			organizationId,
			dto.visibility,
		);
	}

	@Delete("files/:id")
	@ApiOperation({ summary: "Delete a knowledge file" })
	@ApiParam({ name: "id", description: "File ID" })
	@ApiResponse({ status: 200, description: "File deleted" })
	async delete(
		@Param("id") id: string,
		@ActiveOrganizationId() organizationId: string,
		@CurrentUser("id") userId: string,
	) {
		await this.assertMembership(userId, organizationId);
		return this.knowledgeService.delete(id, organizationId);
	}

	/**
	 * Retries processing a failed knowledge file.
	 */
	@Post("files/:id/retry")
	@ApiOperation({ summary: "Retry processing a failed file" })
	@ApiParam({ name: "id", description: "File ID" })
	@ApiResponse({ status: 200, description: "File re-queued" })
	async retry(
		@Param("id") id: string,
		@ActiveOrganizationId() organizationId: string,
		@CurrentUser("id") userId: string,
	) {
		await this.assertMembership(userId, organizationId);
		return this.knowledgeService.retry(id, organizationId);
	}

	/**
	 * Asks a question using the knowledge base (RAG).
	 */
	@Post("ask")
	@ApiOperation({ summary: "Ask a question using knowledge base (RAG)" })
	@ApiResponse({
		status: 200,
		description: "Answer generated from knowledge base",
	})
	@ApiResponse({ status: 403, description: "AI is off or user is not a member" })
	async ask(
		@ActiveOrganizationId() organizationId: string,
		@Body() body: { question: string },
		@CurrentUser("id") userId: string,
	) {
		await this.assertMembership(userId, organizationId);
		await this.aiBehaviorService.assertAiEnabled(organizationId);
		return this.knowledgeRagService.answerQuestion(
			body.question,
			organizationId,
			"AGENT",
		);
	}
}
