import type { APIError, ApiResponse } from "@package/api-client";

export namespace AdminKnowledgeFile {
	export type State =
		| "WAITING_TO_INDEX"
		| "INDEXING"
		| "INDEXED"
		| "COULDNT_READ"
		| "COULDNT_INDEX"
		| "EXCLUDED";

	export interface Row {
		id: string;
		name: string;
		sizeBytes: number;
		state: State;
		reasonMessage: string | null;
		createdAt: string;
		organization: { id: string; name: string };
		chunkCount: number;
	}
}

export namespace AdminKnowledgeFileListQuery {
	export interface Params {
		page: number;
		limit: number;
		search?: string;
		state?: AdminKnowledgeFile.State;
	}

	export type Response = ApiResponse<AdminKnowledgeFile.Row[]>;
	export type ErrorResponse = APIError;
}
