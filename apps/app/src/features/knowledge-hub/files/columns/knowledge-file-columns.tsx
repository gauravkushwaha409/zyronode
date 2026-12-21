import { formatBytes, formatDate } from "@package/hooks";
import { Button, type ColumnDef, Icon, Typography } from "@package/ui";
import { KnowledgeFileStateBadge } from "../components/knowledge-file-state-badge";
import type { KnowledgeFile } from "../types/knowledge-file.types";

export function getKnowledgeFileColumns({
	handleDelete,
	handleRetry,
}: {
	handleDelete: (file: KnowledgeFile) => void;
	handleRetry: (fileId: string) => void;
}): ColumnDef<KnowledgeFile>[] {
	return [
		{
			accessorKey: "name",
			header: "Name",
			cell: ({ row }) => (
				<div>
					<Typography.T3 weight="medium">{row.original.name}</Typography.T3>
					<Typography.T5 className="text-gray-500">
						{formatBytes(row.original.sizeBytes)}
					</Typography.T5>
				</div>
			),
		},
		{
			accessorKey: "state",
			header: "State",
			cell: ({ row }) => (
				<KnowledgeFileStateBadge
					state={row.original.state}
					truncated={row.original.truncated}
				/>
			),
		},
		{
			accessorKey: "textCharCount",
			header: "Characters",
			cell: ({ row }) => (
				<Typography.T5>{row.original.textCharCount.toLocaleString()}</Typography.T5>
			),
		},
		{
			accessorKey: "createdAt",
			header: "Uploaded",
			cell: ({ row }) => (
				<Typography.T5 className="text-gray-500">
					{formatDate(row.original.createdAt)}
				</Typography.T5>
			),
		},
		{
			id: "actions",
			header: "Actions",
			cell: ({ row }) => (
				<div className="flex items-center gap-2">
					{(row.original.state === "COULDNT_INDEX" ||
						row.original.state === "COULDNT_READ") && (
						<Button
							variant="ghost"
							size="icon"
							onClick={() => handleRetry(row.original.id)}
							aria-label="Try again"
							title="Try again"
						>
							<Icon name="refresh" />
						</Button>
					)}
					<Button
						variant="ghost"
						size="icon"
						onClick={() => handleDelete(row.original)}
						aria-label="Delete file"
						title="Delete file"
					>
						<Icon name="delete" />
					</Button>
				</div>
			),
		},
	];
}
