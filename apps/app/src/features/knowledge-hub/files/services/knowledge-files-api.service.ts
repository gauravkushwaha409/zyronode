import { type AxiosRequestConfig, BaseAPIService } from "@package/api-client";
import { CONFIG } from "@/config";
import { apiClient } from "@/lib";
import type {
	KnowledgeFile,
	KnowledgeFileLimits,
	KnowledgeFilesFilters,
	KnowledgeFilesResponse,
} from "../types/knowledge-file.types";

class KnowledgeFilesApiService extends BaseAPIService {
	async list(
		params?: KnowledgeFilesFilters,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		return super.get<KnowledgeFilesResponse>(CONFIG.ENDPOINTS.KNOWLEDGE.FILES, {
			params,
			...axiosConfiguration,
		});
	}

	async getFile(fileId: string, axiosConfiguration?: AxiosRequestConfig) {
		return super.get<KnowledgeFile>(
			CONFIG.ENDPOINTS.KNOWLEDGE.FILE(fileId),
			axiosConfiguration,
		);
	}

	async upload(
		file: File,
		onProgress?: (percent: number) => void,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		const formData = new FormData();
		formData.append("file", file);

		return super.post<KnowledgeFile, never, FormData>(
			CONFIG.ENDPOINTS.KNOWLEDGE.FILES,
			formData,
			{
				headers: {
					"Content-Type": "multipart/form-data",
				},
				onUploadProgress: (event) => {
					if (!onProgress || !event.total) return;
					onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)));
				},
				...axiosConfiguration,
			},
		);
	}

	async getLimits(axiosConfiguration?: AxiosRequestConfig) {
		return super.get<KnowledgeFileLimits>(
			CONFIG.ENDPOINTS.KNOWLEDGE.FILE_LIMITS,
			axiosConfiguration,
		);
	}

	async deleteFile(fileId: string, axiosConfiguration?: AxiosRequestConfig) {
		return super.delete(
			CONFIG.ENDPOINTS.KNOWLEDGE.FILE(fileId),
			axiosConfiguration,
		);
	}

	async retry(fileId: string, axiosConfiguration?: AxiosRequestConfig) {
		return super.post<KnowledgeFile>(
			CONFIG.ENDPOINTS.KNOWLEDGE.FILE_RETRY(fileId),
			undefined,
			axiosConfiguration,
		);
	}
}

export const knowledgeFilesApiService = new KnowledgeFilesApiService(apiClient);
