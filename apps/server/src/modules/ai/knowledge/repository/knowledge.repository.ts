import { Injectable } from "@nestjs/common";
import type { Prisma } from "../../../../generated/prisma/client";
import { PrismaService } from "../../../../infrastructure/prisma/prisma.service";

export interface CreateKnowledgeFileData {
	organizationId: string;
	name: string;
	fileType: string;
	sizeBytes: number;
	s3Key: string;
}

export interface UpdateKnowledgeFileData {
	state?: string;
	reason?: string | null;
	reasonMessage?: string | null;
	truncated?: boolean;
	textCharCount?: number;
	visibility?: string;
	extractedText?: string;
}

export interface ListKnowledgeFilesParams {
	organizationId: string;
	q?: string;
	state?: string;
	page: number;
	limit: number;
}

@Injectable()
export class KnowledgeRepository {
	constructor(private readonly prisma: PrismaService) {}

	async create(data: CreateKnowledgeFileData) {
		return this.prisma.knowledgeFile.create({ data });
	}

	async findById(id: string) {
		return this.prisma.knowledgeFile.findUnique({ where: { id } });
	}

	async findByIdAndOrg(id: string, organizationId: string) {
		return this.prisma.knowledgeFile.findFirst({
			where: { id, organizationId },
		});
	}

	async countByOrg(organizationId: string) {
		return this.prisma.knowledgeFile.count({ where: { organizationId } });
	}

	/** IDs of the organization's files that may be used to answer customers. */
	async findPublicFileIds(organizationId: string): Promise<string[]> {
		const files = await this.prisma.knowledgeFile.findMany({
			where: { organizationId, visibility: "PUBLIC" },
			select: { id: true },
		});
		return files.map((file) => file.id);
	}

	/**
	 * Number of indexed chunks per file; files without chunks are absent.
	 * Raw SQL because LangChainService creates and owns the chunk table, so
	 * Prisma has no model for it.
	 */
	async countChunksByFile(fileIds: string[]): Promise<Map<string, number>> {
		if (fileIds.length === 0) return new Map();

		const rows = await this.prisma.$queryRaw<{ fileId: string; count: number }[]>`
			SELECT metadata->>'fileId' AS "fileId", COUNT(*)::int AS "count"
			FROM langchain.knowledge_chunks
			WHERE metadata->>'fileId' = ANY(${fileIds})
			GROUP BY 1
		`;
		return new Map(rows.map((row) => [row.fileId, row.count]));
	}

	async list(params: ListKnowledgeFilesParams) {
		const { organizationId, q, state, page, limit } = params;

		const where: Prisma.KnowledgeFileWhereInput = { organizationId };

		if (q) {
			where.name = { contains: q, mode: "insensitive" };
		}
		if (state) {
			where.state = state as Prisma.KnowledgeFileWhereInput["state"];
		}

		const [items, total] = await this.prisma.$transaction([
			this.prisma.knowledgeFile.findMany({
				where,
				orderBy: { createdAt: "desc" },
				skip: (page - 1) * limit,
				take: limit,
				select: {
					id: true,
					name: true,
					fileType: true,
					sizeBytes: true,
					state: true,
					reason: true,
					reasonMessage: true,
					truncated: true,
					textCharCount: true,
					visibility: true,
					createdAt: true,
					updatedAt: true,
				},
			}),
			this.prisma.knowledgeFile.count({ where }),
		]);

		return {
			items,
			total,
			page,
			limit,
			totalPages: Math.ceil(total / limit),
		};
	}

	async update(id: string, data: UpdateKnowledgeFileData) {
		return this.prisma.knowledgeFile.update({
			where: { id },
			data: data as Prisma.KnowledgeFileUpdateInput,
		});
	}

	async delete(id: string) {
		return this.prisma.knowledgeFile.delete({ where: { id } });
	}
}
