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
		organizationId: string,
		params?: KnowledgeFilesFilters,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		return super.get<KnowledgeFilesResponse>(
			CONFIG.ENDPOINTS.KNOWLEDGE.FILES(organizationId),
			{
				params,
				...axiosConfiguration,
			},
		);
	}

	async getFile(
		organizationId: string,
		fileId: string,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		return super.get<KnowledgeFile>(
			CONFIG.ENDPOINTS.KNOWLEDGE.FILE(organizationId, fileId),
			axiosConfiguration,
		);
	}

	async upload(
		organizationId: string,
		file: File,
		onProgress?: (percent: number) => void,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		const formData = new FormData();
		formData.append("file", file);

		return super.post<KnowledgeFile, never, FormData>(
			CONFIG.ENDPOINTS.KNOWLEDGE.FILES(organizationId),
			formData,
			{
				headers: {
					"Content-Type": "multipart/form-data",
				},
				onUploadProgress: (event) => {
					if (!onProgress || !event.total) return;
					onProgress(
						Math.min(100, Math.round((event.loaded / event.total) * 100)),
					);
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

	async deleteFile(
		organizationId: string,
		fileId: string,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		return super.delete(
			CONFIG.ENDPOINTS.KNOWLEDGE.FILE(organizationId, fileId),
			axiosConfiguration,
		);
	}

	async retry(
		organizationId: string,
		fileId: string,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		return super.post<KnowledgeFile>(
			CONFIG.ENDPOINTS.KNOWLEDGE.FILE_RETRY(organizationId, fileId),
			undefined,
			axiosConfiguration,
		);
	}
}

export const knowledgeFilesApiService = new KnowledgeFilesApiService(apiClient);