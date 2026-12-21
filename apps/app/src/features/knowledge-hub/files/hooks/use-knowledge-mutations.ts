import { useMutation } from "@package/query";
import { CONFIG } from "@/config";
import { knowledgeFilesApiService } from "../services/knowledge-files-api.service";

/**
 * Mutation hook for uploading a knowledge file
 */
export function useUploadKnowledgeFileMutation(organizationId: string) {
	return useMutation(
		({
			file,
			onProgress,
		}: {
			file: File;
			onProgress?: (percent: number) => void;
		}) => knowledgeFilesApiService.upload(file, onProgress),
		{
			invalidateKeys: [CONFIG.QUERY_KEY.KNOWLEDGE.ALL(organizationId)],
		},
	);
}

/**
 * Mutation hook for deleting a knowledge file
 */
export function useDeleteKnowledgeFileMutation(organizationId: string) {
	return useMutation(
		(fileId: string) => knowledgeFilesApiService.deleteFile(fileId),
		{
			invalidateKeys: [CONFIG.QUERY_KEY.KNOWLEDGE.ALL(organizationId)],
		},
	);
}

/**
 * Mutation hook for retrying a failed knowledge file
 */
export function useRetryKnowledgeFileMutation(organizationId: string) {
	return useMutation(
		(fileId: string) => knowledgeFilesApiService.retry(fileId),
		{
			invalidateKeys: [CONFIG.QUERY_KEY.KNOWLEDGE.ALL(organizationId)],
		},
	);
}
