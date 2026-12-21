import { Badge } from "@package/ui";
import type { KnowledgeFileState } from "../types/knowledge-file.types";

const STATE_CONFIG: Record<
	KnowledgeFileState,
	{ label: string; variant: "default" | "secondary" | "alert" | "info" }
> = {
	WAITING_TO_INDEX: { label: "Waiting to index", variant: "secondary" },
	INDEXING: { label: "Indexing…", variant: "info" },
	INDEXED: { label: "Indexed", variant: "default" },
	COULDNT_READ: { label: "Couldn't read", variant: "alert" },
	COULDNT_INDEX: { label: "Couldn't index", variant: "alert" },
	EXCLUDED: { label: "Excluded", variant: "secondary" },
};

interface KnowledgeFileStateBadgeProps {
	state: KnowledgeFileState;
	truncated?: boolean;
}

export function KnowledgeFileStateBadge({
	state,
	truncated,
}: KnowledgeFileStateBadgeProps) {
	const config = STATE_CONFIG[state];

	if (state === "INDEXED" && truncated) {
		return (
			<Badge variant={config.variant}>
				Indexed — first 2,000,000 characters only
			</Badge>
		);
	}

	return <Badge variant={config.variant}>{config.label}</Badge>;
}
