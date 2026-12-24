import { createFileRoute } from "@tanstack/react-router";
import { KnowledgeFilesList } from "@/features/knowledge/components/knowledge-files-list";

export const Route = createFileRoute("/_shell/knowledge")({
	component: KnowledgeFilesList,
});
