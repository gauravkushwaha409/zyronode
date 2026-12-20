import { Processor, WorkerHost } from "@nestjs/bullmq";
import type { Job } from "bullmq";
import { Injectable, Logger } from "@nestjs/common";
import { S3Service } from "../storage/s3.service";
import { LangChainService } from "./langchain.service";
import { KnowledgeRepository } from "./knowledge.repository";
import { INDEX_FILE_JOB, KNOWLEDGE_QUEUE_NAME } from "./constants/knowledge.constants";

interface IndexFileJobData {
	fileId: string;
}

/**
 * Bull queue worker for processing uploaded knowledge files.
 * Downloads from S3, extracts text, chunks, embeds, and stores in pgvector.
 */
@Processor(KNOWLEDGE_QUEUE_NAME)
@Injectable()
export class KnowledgeProcessor extends WorkerHost {
	private readonly logger = new Logger(KnowledgeProcessor.name);

	constructor(
		private readonly knowledgeRepository: KnowledgeRepository,
		private readonly s3Service: S3Service,
		private readonly langchainService: LangChainService,
	) {
		super();
	}

	async process(job: Job): Promise<unknown> {
		switch (job.name) {
			case INDEX_FILE_JOB:
				return this.indexFile(job as Job<IndexFileJobData>);
			default:
				this.logger.warn(`Unknown job name: ${job.name}`);
				return undefined;
		}
	}

	private async indexFile(job: Job<IndexFileJobData>) {
		const { fileId } = job.data;
		this.logger.log(`Processing file: ${fileId}`);

		// Update state to INDEXING.
		await this.knowledgeRepository.update(fileId, { state: "INDEXING" });

		try {
			// Fetch file metadata.
			const file = await this.knowledgeRepository.findById(fileId);
			if (!file) {
				throw new Error(`File not found: ${fileId}`);
			}

			// Download from S3.
			const buffer = await this.s3Service.getObject(file.s3Key);

			// Extract text based on file type.
			const text = await this.extractText(file.fileType, buffer);
			if (!text || text.trim().length === 0) {
				await this.markFailed(fileId, "no_text", "No readable text found in the file.");
				return;
			}

			// Update extracted text and char count.
			await this.knowledgeRepository.update(fileId, {
				extractedText: text,
				textCharCount: text.length,
			});

			// Chunk and index.
			const chunks = await this.langchainService.splitText(text, {
				fileId: file.id,
				organizationId: file.organizationId,
				fileName: file.name,
			});

			await this.langchainService.indexDocuments(chunks);

			// Mark as indexed.
			await this.knowledgeRepository.update(fileId, { state: "INDEXED" });

			this.logger.log(`File indexed: ${file.name} (${fileId}, ${chunks.length} chunks)`);
		} catch (error) {
			const message = error instanceof Error ? error.message : "Unknown error";
			this.logger.error(`File processing failed: ${fileId} — ${message}`);

			// Determine failure reason.
			const reason = this.classifyError(error);
			await this.markFailed(fileId, reason, message);

			throw error; // Re-throw so BullMQ can retry.
		}
	}

	/**
	 * Extract text from a file buffer based on its type.
	 * Uses LangChain document loaders for PDF and DOCX.
	 */
	private async extractText(fileType: string, buffer: Uint8Array): Promise<string> {
		switch (fileType) {
			case "pdf": {
				const { PDFLoader } = await import("@langchain/community/document_loaders/fs/pdf");
				const { Readable } = await import("node:stream");
				const loader = new PDFLoader(Readable.from(buffer) as any);
				const docs = await loader.load();
				return docs.map((d) => d.pageContent).join("\n");
			}
			case "docx": {
				const { DocxLoader } = await import("@langchain/community/document_loaders/fs/docx");
				const { Readable } = await import("node:stream");
				const loader = new DocxLoader(Readable.from(buffer) as any);
				const docs = await loader.load();
				return docs.map((d) => d.pageContent).join("\n");
			}
			case "txt":
			case "md":
			case "csv": {
				return Buffer.from(buffer).toString("utf-8");
			}
			default:
				throw new Error(`Unsupported file type: ${fileType}`);
		}
	}

	/**
	 * Classify the error to determine the failure reason.
	 */
	private classifyError(error: unknown): string {
		const message = error instanceof Error ? error.message : "";
		if (message.includes("no selectable text") || message.includes("pdf_no_text")) {
			return "pdf_no_text";
		}
		if (message.includes("security")) {
			return "security_check_failed";
		}
		if (message.includes("embedding") || message.includes("embed")) {
			return "embedding_failed";
		}
		return "unreadable";
	}

	/**
	 * Mark a file as failed with a reason.
	 */
	private async markFailed(fileId: string, reason: string, message: string) {
		await this.knowledgeRepository.update(fileId, {
			state: reason === "embedding_failed" ? "COULDNT_INDEX" : "COULDNT_READ",
			reason,
			reasonMessage: message,
		});
	}
}