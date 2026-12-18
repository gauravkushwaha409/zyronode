import { Button, Typography, type ColumnDef } from "@package/ui";
import { formatBytes, formatDate } from "@package/hooks";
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
				<Typography.T5>
					{row.original.textCharCount.toLocaleString()}
				</Typography.T5>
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
					{row.original.state === "COULDNT_INDEX" && (
						<Button
							variant="ghost"
							size="sm"
							onClick={() => handleRetry(row.original.id)}
						>
							Try again
						</Button>
					)}
					<Button
						variant="ghost"
						size="sm"
						onClick={() => handleDelete(row.original)}
					>
						Delete
					</Button>
				</div>
			),
		},
	];
}