import { Injectable } from "@nestjs/common";
import type { Prisma } from "@/generated/prisma/client";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { pagination } from "@/modules/admin/common/pagination";
import { KnowledgeRepository } from "@/modules/ai/knowledge/repository";
import { ListAdminKnowledgeFilesDto } from "./dto/list-admin-knowledge-files.dto";

@Injectable()
export class AdminKnowledgeService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly knowledgeRepository: KnowledgeRepository,
	) {}

	/**
	 * Lists knowledge files across all organizations. Returns metadata only:
	 * customers' extracted text, chunk text and S3 keys must not be exposed here.
	 */
	async listFiles(query: ListAdminKnowledgeFilesDto) {
		const { page, limit, skip } = pagination(query.page, query.limit);
		const search = query.search?.trim();

		const where: Prisma.KnowledgeFileWhereInput = {
			...(query.state ? { state: query.state } : {}),
			...(search
				? {
						OR: [
							{ name: { contains: search, mode: "insensitive" } },
							{
								organization: {
									name: { contains: search, mode: "insensitive" },
								},
							},
						],
					}
				: {}),
		};

		const [files, total] = await this.prisma.$transaction([
			this.prisma.knowledgeFile.findMany({
				where,
				orderBy: [{ createdAt: "desc" }, { id: "desc" }],
				skip,
				take: limit,
				select: {
					id: true,
					name: true,
					sizeBytes: true,
					state: true,
					reasonMessage: true,
					createdAt: true,
					organization: { select: { id: true, name: true } },
				},
			}),
			this.prisma.knowledgeFile.count({ where }),
		]);
		const chunkCounts = await this.knowledgeRepository.countChunksByFile(
			files.map((file) => file.id),
		);
		const totalPages = Math.ceil(total / limit);

		return {
			message: "Knowledge files fetched successfully",
			data: files.map((file) => ({
				...file,
				chunkCount: chunkCounts.get(file.id) ?? 0,
			})),
			pagination: {
				page,
				page_size: limit,
				total,
				total_pages: totalPages,
				has_next: page < totalPages,
				has_previous: page > 1,
			},
		};
	}
}
