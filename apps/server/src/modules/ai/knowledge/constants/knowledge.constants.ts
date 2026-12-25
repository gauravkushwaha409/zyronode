/**
 * Constants for the Knowledge Hub file upload and processing pipeline.
 */

/** Accepted file extensions for knowledge base documents (PDF only). */
export const ACCEPTED_EXTENSIONS = [".pdf"] as const;

/** Maximum file size in bytes (20 MB). */
export const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024;

/** Maximum number of files per upload batch. */
export const MAX_FILES_PER_DROP = 20;

/** Maximum file name length. */
export const MAX_NAME_LENGTH = 200;

/** Default max file size in MB (fallback when limits API not available). */
export const DEFAULT_MAX_FILE_MB = 20;

/** Maximum number of files per organization. */
export const MAX_FILES_PER_ORG = 200;

/** Page size for listing files. */
export const FILES_PAGE_SIZE = 50;

/** Search debounce time in milliseconds. */
export const SEARCH_DEBOUNCE_MS = 400;

/** Stale time for file list queries in milliseconds. */
export const STALE_TIME_MS = 30_000;

/** Upload timeout in milliseconds (10 minutes). */
export const UPLOAD_TIMEOUT_MS = 10 * 60 * 1000;

/** Queue name for knowledge file processing. */
export const KNOWLEDGE_QUEUE_NAME = "knowledge-processing";

/** Job name for indexing a file. */
export const INDEX_FILE_JOB = "index-file";

/** Number of retry attempts for failed jobs. */
export const JOB_RETRY_ATTEMPTS = 3;

/** Backoff delay for job retries in milliseconds. */
export const JOB_RETRY_DELAY_MS = 5000;

/** Chunk size for text splitting (characters). */
export const CHUNK_SIZE = 1000;

/** Chunk overlap for text splitting (characters). */
export const CHUNK_OVERLAP = 200;

/** Number of chunks to retrieve for RAG queries. */
export const RETRIEVAL_TOP_K = 5;

/** Embedding model to use via OpenRouter. */
export const EMBEDDING_MODEL = "openai/text-embedding-3-small";

/** Embedding dimensions (must match the model). text-embedding-3-small emits 1536, matching the pgvector schema. */
export const EMBEDDING_DIMENSIONS = 1536;

/** Vector store table name. */
export const VECTOR_TABLE_NAME = "knowledge_chunks";

/** S3 key prefix for knowledge files. */
export const S3_KNOWLEDGE_PREFIX = "knowledge";

/**
 * Reply posted when the knowledge base has nothing relevant to the visitor's
 * question — honest handoff instead of an ungrounded guess.
 */
export const AI_HANDOFF_COPY =
	"I don't have that information — a teammate will follow up shortly.";
