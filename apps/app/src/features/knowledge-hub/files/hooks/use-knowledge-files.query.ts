import { useQuery } from "@package/query";
import { CONFIG } from "@/config";
import { knowledgeFilesApiService } from "../services/knowledge-files-api.service";
import type { KnowledgeFilesFilters } from "../types/knowledge-file.types";

export function useKnowledgeFilesQuery(
	organizationId: string,
	filters?: KnowledgeFilesFilters,
) {
	return useQuery(
		CONFIG.QUERY_KEY.KNOWLEDGE.FILES(organizationId, filters),
		() => knowledgeFilesApiService.list(organizationId, filters),
		undefined,
		{
			refetchOnMount: true,
			refetchInterval: (query) => {
				// Poll only while non-terminal states exist
				// ApiResponse<AxiosResponse<ServerResponse<T>>> → query.state.data.data.data
				const filesData = query.state.data?.data?.data;
				if (!filesData) return false;
				const hasNonTerminal = filesData.items.some(
					(f: { state: string }) =>
						f.state === "WAITING_TO_INDEX" || f.state === "INDEXING",
				);
				return hasNonTerminal ? 3000 : false;
			},
		},
	);
}
