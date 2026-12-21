export type KnowledgeFileState =
	| "WAITING_TO_INDEX"
	| "INDEXING"
	| "INDEXED"
	| "COULDNT_READ"
	| "COULDNT_INDEX"
	| "EXCLUDED";

export type KnowledgeFileVisibility = "PUBLIC" | "INTERNAL";

export interface KnowledgeFile {
	id: string;
	name: string;
	fileType: string;
	sizeBytes: number;
	state: KnowledgeFileState;
	reason: string | null;
	reasonMessage: string | null;
	truncated: boolean;
	textCharCount: number;
	visibility: KnowledgeFileVisibility;
	createdAt: string;
	updatedAt: string;
}

export interface KnowledgeFilesResponse {
	items: KnowledgeFile[];
	total: number;
	page: number;
	limit: number;
	totalPages: number;
}

export interface KnowledgeFilesFilters {
	q?: string;
	state?: KnowledgeFileState;
	page?: number;
	limit?: number;
}

export interface KnowledgeFileLimits {
	max_file_mb: number;
}
