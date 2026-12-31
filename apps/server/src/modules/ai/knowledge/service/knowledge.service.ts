import { randomUUID } from "node:crypto";
import { InjectQueue } from "@nestjs/bullmq";
import {
	BadRequestException,
	Injectable,
	Logger,
	NotFoundException,
} from "@nestjs/common";
import type { Queue } from "bullmq";
import { S3Service } from "@/infrastructure/storage/s3.service";
import {
	ACCEPTED_EXTENSIONS,
	INDEX_FILE_JOB,
	JOB_RETRY_ATTEMPTS,
	JOB_RETRY_DELAY_MS,
	KNOWLEDGE_QUEUE_NAME,
	MAX_FILE_SIZE_BYTES,
	MAX_FILES_PER_ORG,
	MAX_NAME_LENGTH,
	S3_KNOWLEDGE_PREFIX,
} from "@/modules/ai/knowledge/constants/knowledge.constants";
import { LangChainService } from "@/modules/ai/knowledge/langchain.service";
import { KnowledgeRepository } from "@/modules/ai/knowledge/repository";

export interface UploadKnowledgeFileInput {
	organizationId: string;
	file: Express.Multer.File;
}

export interface ListKnowledgeFilesInput {
	organizationId: string;
	q?: string;
	state?: string;
	page: number;
	limit: number;
}

@Injectable()
export class KnowledgeService {
	private readonly logger = new Logger(KnowledgeService.name);

	constructor(
		private readonly repository: KnowledgeRepository,
		private readonly s3: S3Service,
		private readonly langchainService: LangChainService,
		@InjectQueue(KNOWLEDGE_QUEUE_NAME)
		private readonly queue: Queue,
	) {}

	/**
	 * Upload a file: validate, store in S3, create DB row, enqueue processing job.
	 */
	async upload(input: UploadKnowledgeFileInput) {
		const { organizationId, file } = input;

		// Validate file extension.
		const ext = this.getFileExtension(file.originalname);
		if (
			!ACCEPTED_EXTENSIONS.includes(ext as (typeof ACCEPTED_EXTENSIONS)[number])
		) {
			throw new BadRequestException(
				`File type "${ext}" is not allowed. Accepted: ${ACCEPTED_EXTENSIONS.join(", ")}`,
			);
		}

		// Validate file size.
		if (file.size > MAX_FILE_SIZE_BYTES) {
			throw new BadRequestException(
				`File is too large. Maximum size is ${MAX_FILE_SIZE_BYTES / 1024 / 1024} MB.`,
			);
		}

		// Validate file name length.
		if (file.originalname.length > MAX_NAME_LENGTH) {
			throw new BadRequestException(
				`File name must be ${MAX_NAME_LENGTH} characters or less.`,
			);
		}

		// Check per-org file limit.
		const fileCount = await this.repository.countByOrg(organizationId);
		if (fileCount >= MAX_FILES_PER_ORG) {
			throw new BadRequestException(
				`Maximum ${MAX_FILES_PER_ORG} files per organization reached.`,
			);
		}

		// Store in S3.
		const s3Key = `${S3_KNOWLEDGE_PREFIX}/${organizationId}/${randomUUID()}-${file.originalname}`;
		await this.s3.putObject({
			key: s3Key,
			body: file.buffer,
			contentType: file.mimetype,
		});

		// Create DB row.
		const knowledgeFile = await this.repository.create({
			organizationId,
			name: file.originalname,
			fileType: ext.replace(".", ""),
			sizeBytes: file.size,
			s3Key,
		});

		// Enqueue processing job.
		await this.queue.add(
			INDEX_FILE_JOB,
			{ fileId: knowledgeFile.id },
			{
				attempts: JOB_RETRY_ATTEMPTS,
				backoff: { type: "exponential", delay: JOB_RETRY_DELAY_MS },
			},
		);

		this.logger.log(`File uploaded: ${knowledgeFile.name} (${knowledgeFile.id})`);

		return knowledgeFile;
	}

	/**
	 * List files for an organization with search, state filter, and pagination.
	 */
	async list(input: ListKnowledgeFilesInput) {
		return this.repository.list(input);
	}

	/**
	 * Get a single file by ID.
	 */
	async getFile(fileId: string, organizationId: string) {
		const file = await this.repository.findByIdAndOrg(fileId, organizationId);
		if (!file) {
			throw new NotFoundException("File not found");
		}
		return file;
	}

	/**
	 * Update file visibility.
	 */
	async updateVisibility(
		fileId: string,
		organizationId: string,
		visibility: "PUBLIC" | "INTERNAL",
	) {
		await this.getFile(fileId, organizationId);

		return this.repository.update(fileId, { visibility });
	}

	/**
	 * Delete a file: remove from S3, delete chunks from vector store, delete DB row.
	 * The actual chunk deletion is handled by the processor or LangChainService.
	 */
	async delete(fileId: string, organizationId: string) {
		const file = await this.getFile(fileId, organizationId);

		await this.langchainService.deleteFileChunks(fileId);
		await this.s3.deleteObject(file.s3Key);
		await this.repository.delete(fileId);

		this.logger.log(`File deleted: ${file.name} (${fileId})`);

		return { id: fileId };
	}

	/**
	 * Retry a failed file: reset state and re-enqueue.
	 */
	async retry(fileId: string, organizationId: string) {
		const file = await this.getFile(fileId, organizationId);

		if (file.state === "INDEXED") {
			throw new BadRequestException("File is already indexed");
		}

		// Reset state and re-enqueue.
		await this.repository.update(fileId, {
			state: "WAITING_TO_INDEX",
			reason: null,
			reasonMessage: null,
		});

		await this.queue.add(
			INDEX_FILE_JOB,
			{ fileId },
			{
				attempts: JOB_RETRY_ATTEMPTS,
				backoff: { type: "exponential", delay: JOB_RETRY_DELAY_MS },
			},
		);

		this.logger.log(`File retry enqueued: ${file.name} (${fileId})`);

		return { id: fileId, state: "WAITING_TO_INDEX" };
	}

	/**
	 * Get file limits (max file size in MB).
	 */
	getFileLimits() {
		return { max_file_mb: MAX_FILE_SIZE_BYTES / 1024 / 1024 };
	}

	private getFileExtension(filename: string): string {
		const lastDot = filename.lastIndexOf(".");
		if (lastDot === -1) return "";
		return filename.slice(lastDot).toLowerCase();
	}
}
