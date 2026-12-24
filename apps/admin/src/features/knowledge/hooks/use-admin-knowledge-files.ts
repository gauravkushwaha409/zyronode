import { useQuery } from "@package/query";
import { ADMIN_QUERY_KEY } from "@/config/admin-api";
import { adminKnowledgeService } from "../services/admin-knowledge.service";
import type { AdminKnowledgeFileListQuery } from "../types";

export function useAdminKnowledgeFilesQuery(
	params: AdminKnowledgeFileListQuery.Params,
) {
	return useQuery<
		AdminKnowledgeFileListQuery.Response,
		AdminKnowledgeFileListQuery.ErrorResponse
	>(
		[
			...ADMIN_QUERY_KEY.KNOWLEDGE.FILES,
			params.page,
			params.limit,
			params.search ?? "",
			params.state ?? "",
		],
		() => adminKnowledgeService.listFiles(params),
		undefined,
		{ placeholderData: (previous) => previous },
	);
}
