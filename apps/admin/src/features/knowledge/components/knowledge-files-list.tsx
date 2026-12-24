import { formatBytes } from "@package/hooks";
import {
	Badge,
	type BadgeProps,
	type ColumnDef,
	Input,
	SelectWrapper,
	Table,
	Typography,
} from "@package/ui";
import { useEffect, useState } from "react";
import { TablePagination } from "@/components/shared/table-pagination";
import { useAdminKnowledgeFilesQuery } from "../hooks/use-admin-knowledge-files";
import type { AdminKnowledgeFile } from "../types";

const PAGE_SIZE = 10;
const ALL_STATES = "ALL";

const STATE_CONFIG: Record<
	AdminKnowledgeFile.State,
	{ label: string; variant: BadgeProps["variant"] }
> = {
	WAITING_TO_INDEX: { label: "Waiting to index", variant: "secondary" },
	INDEXING: { label: "Indexing", variant: "info" },
	INDEXED: { label: "Indexed", variant: "success" },
	COULDNT_READ: { label: "Couldn't read", variant: "alert" },
	COULDNT_INDEX: { label: "Couldn't index", variant: "alert" },
	EXCLUDED: { label: "Excluded", variant: "secondary" },
};

const STATE_OPTIONS = [
	{ value: ALL_STATES, label: "All states" },
	...Object.entries(STATE_CONFIG).map(([value, { label }]) => ({
		value,
		label,
	})),
];

function isFailed(state: AdminKnowledgeFile.State) {
	return state === "COULDNT_READ" || state === "COULDNT_INDEX";
}

function formatDate(value: string) {
	return new Intl.DateTimeFormat(undefined, {
		dateStyle: "medium",
	}).format(new Date(value));
}

const columns: ColumnDef<AdminKnowledgeFile.Row>[] = [
	{
		id: "file",
		header: "File",
		size: 260,
		cell: ({ row }) => (
			<p className="truncate font-medium text-gray-950" title={row.original.name}>
				{row.original.name}
			</p>
		),
	},
	{
		id: "organization",
		header: "Organization",
		size: 180,
		cell: ({ row }) => (
			<p className="truncate" title={row.original.organization.name}>
				{row.original.organization.name}
			</p>
		),
	},
	{
		id: "state",
		header: "State",
		size: 240,
		cell: ({ row }) => {
			const { state, reasonMessage } = row.original;
			const { label, variant } = STATE_CONFIG[state];
			return (
				<div className="min-w-0 space-y-1">
					<Badge variant={variant} size="sm">
						{label}
					</Badge>
					{isFailed(state) && reasonMessage && (
						<p className="truncate text-gray-500" title={reasonMessage}>
							{reasonMessage}
						</p>
					)}
				</div>
			);
		},
	},
	{
		id: "chunks",
		header: "Chunks",
		size: 80,
		cell: ({ row }) => row.original.chunkCount,
	},
	{
		id: "size",
		header: "Size",
		size: 90,
		cell: ({ row }) => formatBytes(row.original.sizeBytes),
	},
	{
		id: "createdAt",
		header: "Uploaded",
		size: 120,
		cell: ({ row }) => formatDate(row.original.createdAt),
	},
];

export function KnowledgeFilesList() {
	const [page, setPage] = useState(1);
	const [search, setSearch] = useState("");
	const [debouncedSearch, setDebouncedSearch] = useState("");
	const [state, setState] = useState(ALL_STATES);

	useEffect(() => {
		const timeout = setTimeout(() => setDebouncedSearch(search.trim()), 300);
		return () => clearTimeout(timeout);
	}, [search]);

	const filesQuery = useAdminKnowledgeFilesQuery({
		page,
		limit: PAGE_SIZE,
		search: debouncedSearch || undefined,
		state: state === ALL_STATES ? undefined : (state as AdminKnowledgeFile.State),
	});

	const items = filesQuery.data?.data.data ?? [];
	const pagination = filesQuery.data?.data.pagination;
	const totalPages = Math.max(pagination?.total_pages ?? 1, 1);

	return (
		<div className="h-full space-y-4 overflow-y-auto p-6">
			<div>
				<Typography.T1 weight="semibold" className="text-gray-950">
					Knowledge
				</Typography.T1>
				<Typography.T3 className="mt-2 text-gray-500">
					Files uploaded by every organization and how they were indexed.
				</Typography.T3>
			</div>

			<div className="flex items-center gap-3">
				<Input
					value={search}
					onChange={(event) => {
						setSearch(event.target.value);
						setPage(1);
					}}
					placeholder="Search by file or organization"
					className="max-w-sm"
				/>
				<SelectWrapper
					value={state}
					onValueChange={(value) => {
						setState(value);
						setPage(1);
					}}
					options={STATE_OPTIONS}
					selectTriggerProps={{
						className: "w-44",
						"aria-label": "Filter by state",
					}}
				/>
			</div>

			<Table
				data={items}
				columns={columns}
				getRowId={(file) => file.id}
				isPending={filesQuery.isPending}
				isError={filesQuery.isError}
				emptyState={
					<Typography.T4 className="text-gray-500">No files found.</Typography.T4>
				}
			/>

			<TablePagination
				page={page}
				total={pagination?.total ?? 0}
				totalPages={totalPages}
				onPageChange={setPage}
				itemLabel="file"
			/>
		</div>
	);
}
