import { BaseAPIService } from "@package/api-client";
import { ADMIN_ENDPOINTS } from "@/config/admin-api";
import { apiClient } from "@/lib/api-client";
import type { AdminKnowledgeFile, AdminKnowledgeFileListQuery } from "../types";

class AdminKnowledgeService extends BaseAPIService {
	listFiles(params: AdminKnowledgeFileListQuery.Params) {
		return super.get<
			AdminKnowledgeFile.Row[],
			AdminKnowledgeFileListQuery.Response
		>(ADMIN_ENDPOINTS.KNOWLEDGE.FILES, { params });
	}
}

export const adminKnowledgeService = new AdminKnowledgeService(apiClient);
