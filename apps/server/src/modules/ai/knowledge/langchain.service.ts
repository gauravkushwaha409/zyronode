import type { Document } from "@langchain/core/documents";
import { OpenAIEmbeddings } from "@langchain/openai";
import { PGVectorStore } from "@langchain/pgvector";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import {
	Inject,
	Injectable,
	Logger,
	OnModuleDestroy,
	OnModuleInit,
} from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import { Pool } from "pg";
import { aiConfig, databaseConfig } from "../../../config";
import {
	CHUNK_OVERLAP,
	CHUNK_SIZE,
	EMBEDDING_DIMENSIONS,
	EMBEDDING_MODEL,
	RETRIEVAL_TOP_K,
	VECTOR_TABLE_NAME,
} from "./constants/knowledge.constants";

/**
 * Singleton LangChain service. Owns the embeddings client, the text splitter,
 * and the pgvector store connection. Exposes helpers for indexing documents
 * and retrieving relevant chunks for RAG queries.
 *
 * When you migrate to Qdrant later, swap PGVectorStore → QdrantVectorStore
 * here and nothing else changes.
 */
@Injectable()
export class LangChainService implements OnModuleDestroy, OnModuleInit {
	private readonly logger = new Logger(LangChainService.name);
	private vectorStore: PGVectorStore | null = null;

	private readonly embeddings: OpenAIEmbeddings;
	private readonly splitter: RecursiveCharacterTextSplitter;

	constructor(
		@Inject(aiConfig.KEY) private readonly ai: ConfigType<typeof aiConfig>,
		@Inject(databaseConfig.KEY) database: ConfigType<typeof databaseConfig>,
	) {
		this.embeddings = new OpenAIEmbeddings({
			model: EMBEDDING_MODEL,
			apiKey: this.ai.openRouter.apiKey,
			dimensions: EMBEDDING_DIMENSIONS,
			configuration: {
				baseURL: this.ai.openRouter.baseUrl ?? "https://openrouter.ai/api/v1",
			},
		});

		this.splitter = new RecursiveCharacterTextSplitter({
			chunkSize: CHUNK_SIZE,
			chunkOverlap: CHUNK_OVERLAP,
			separators: ["\n\n", "\n", ".", ",", " "],
		});

		// Store the connection string for lazy initialization.
		this.databaseUrl = database.url;
	}

	private readonly databaseUrl: string;

	/**
	 * Lazily initialize (or return the cached) PGVectorStore.
	 * Creates the extension and table if they don't exist.
	 */
	private async getVectorStore(): Promise<PGVectorStore> {
		if (this.vectorStore) return this.vectorStore;

		// Ensure the "langchain" schema exists before PGVectorStore tries to use it.
		const pool = new Pool({ connectionString: this.databaseUrl });
		await pool.query("CREATE SCHEMA IF NOT EXISTS langchain");
		await pool.end();

		this.logger.log("Initializing PGVectorStore...");
		this.vectorStore = await PGVectorStore.initialize(this.embeddings, {
			postgresConnectionOptions: {
				connectionString: this.databaseUrl,
			},
			tableName: VECTOR_TABLE_NAME,
			schemaName: "langchain",
			columns: {
				idColumnName: "id",
				contentColumnName: "content",
				metadataColumnName: "metadata",
				vectorColumnName: "embedding",
			},
			distanceStrategy: "cosine",
			dimensions: EMBEDDING_DIMENSIONS,
		});

		this.logger.log("PGVectorStore initialized");
		return this.vectorStore;
	}

	/**
	 * Split raw text into chunks with metadata.
	 */
	async splitText(
		text: string,
		metadata: Record<string, unknown>,
	): Promise<Document[]> {
		return this.splitter.createDocuments([text], [metadata]);
	}

	/**
	 * Index document chunks into pgvector.
	 * Each chunk is embedded and stored with its metadata.
	 */
	async indexDocuments(chunks: Document[]): Promise<void> {
		const store = await this.getVectorStore();

		// Assign UUIDs so we can track them.
		const ids = chunks.map(() => crypto.randomUUID());

		// Add metadata to each chunk.
		const documentsWithMeta = chunks.map((chunk, index) => ({
			pageContent: chunk.pageContent,
			metadata: {
				...chunk.metadata,
				chunkIndex: index,
			},
		}));

		await store.addDocuments(documentsWithMeta as Document[], { ids });
		this.logger.log(`Indexed ${chunks.length} chunks`);
	}

	/**
	 * Delete all chunks for a given file.
	 */
	async deleteFileChunks(fileId: string): Promise<void> {
		const store = await this.getVectorStore();
		await store.delete({ filter: { fileId } });
		this.logger.log(`Deleted chunks for file ${fileId}`);
	}

	/**
	 * Retrieve the top-K most relevant chunks for a question,
	 * filtered by organization and, when given, limited to `fileIds`.
	 */
	async retrieveRelevantChunks(
		question: string,
		organizationId: string,
		fileIds?: string[],
	): Promise<Document[]> {
		// PGVectorStore turns an empty `in` list into invalid SQL.
		if (fileIds?.length === 0) return [];

		const store = await this.getVectorStore();

		const retriever = store.asRetriever({
			k: RETRIEVAL_TOP_K,
			filter: {
				organizationId,
				...(fileIds ? { fileId: { in: fileIds } } : {}),
			},
		});

		return retriever.invoke(question);
	}

	/**
	 * Format retrieved chunks into a context string for the LLM prompt.
	 */
	formatContext(chunks: Document[]): string {
		return chunks
			.map((chunk) => {
				const fileName = chunk.metadata.fileName ?? "unknown";
				return `[${fileName}]\n${chunk.pageContent}`;
			})
			.join("\n---\n");
	}

	async onModuleInit() {
		// Eagerly initialize to create the langchain schema and table on startup.
		await this.getVectorStore();
		this.logger.log("PGVectorStore schema initialized");
	}

	async onModuleDestroy() {
		if (this.vectorStore) {
			await this.vectorStore.end();
			this.logger.log("PGVectorStore connection closed");
		}
	}
}
