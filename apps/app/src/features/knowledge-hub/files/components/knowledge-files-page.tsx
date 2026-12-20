import { useState } from "react";
import {
	BaseTable,
	Button,
	Skeleton,
	Typography,
	Input,
	SelectWrapper,
} from "@package/ui";
import { KnowledgeFilesDropZone } from "./knowledge-files-drop-zone";
import { getKnowledgeFileColumns, } from "../columns";
import { useKnowledgeFilesQuery } from "../hooks/use-knowledge-files.query";
import { useKnowledgeFileUploads } from "../hooks/use-knowledge-file-uploads";
import { useDeleteKnowledgeFileMutation, useRetryKnowledgeFileMutation } from "../hooks/use-knowledge-mutations";
import { FILES_PAGE_SIZE, FILE_STATE_FILTER_OPTIONS } from "../constants/knowledge-file.constants";
import type { KnowledgeFile, KnowledgeFileState } from "../types/knowledge-file.types";
import { formatBytes } from "@package/hooks";

interface KnowledgeFilesPageProps {
	organizationId: string;
}

export function KnowledgeFilesPage({ organizationId }: KnowledgeFilesPageProps) {
	const [search, setSearch] = useState("");
	const [stateFilter, setStateFilter] = useState<KnowledgeFileState | "">("");
	const [page, setPage] = useState(1);
	const [deleting, setDeleting] = useState<KnowledgeFile | null>(null);

	const handleDelete = (file: KnowledgeFile) => {
		setDeleting(file);
	};

	const confirmDelete = () => {
		if (deleting) {
			deleteMutation.mutate(deleting.id, {
				onSuccess: () => setDeleting(null),
			});
		}
	};

	const handleRetry = (fileId: string) => {
		retryMutation.mutate(fileId);
	};

	const columns = getKnowledgeFileColumns({
		handleDelete,
		handleRetry,
	});

	const filters = {
		q: search || undefined,
		state: stateFilter || undefined,
		page,
		limit: FILES_PAGE_SIZE,
	};

	const { data, isLoading } = useKnowledgeFilesQuery(organizationId, filters);
	const uploads = useKnowledgeFileUploads(organizationId);
	const deleteMutation = useDeleteKnowledgeFileMutation(organizationId);
	const retryMutation = useRetryKnowledgeFileMutation(organizationId);

	const filesData = data?.data?.data;
	const files = filesData?.items ?? [];
	const total = filesData?.total ?? 0;
	const totalPages = filesData?.totalPages ?? 1;

	return (
		<div className="flex flex-col gap-4 p-6">
			<div className="flex items-baseline gap-3">
				<Typography.T2 weight="semibold" className="text-gray-950">
					Files
				</Typography.T2>
				{filesData && (
					<Typography.T5 className="text-gray-500">
						{total.toLocaleString()} {total === 1 ? "file" : "files"}
					</Typography.T5>
				)}
			</div>

			{uploads.dropError && (
				<div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">
					{uploads.dropError}
				</div>
			)}

			<KnowledgeFilesDropZone onFiles={uploads.addFiles} />

			<Typography.T5 className="text-gray-500">
				CSV files are read as plain text documents, not as a
				question-and-answer table. Duplicate content under different names is
				indexed twice.
			</Typography.T5>

			<div className="flex flex-wrap items-center gap-3">
				<Input
					placeholder="Search files"
					value={search}
					onChange={(e) => {
						setSearch(e.target.value);
						setPage(1);
					}}
					className="max-w-xs"
				/>
				<SelectWrapper
					value={stateFilter || "ALL"}
					onValueChange={(value) => {
						setStateFilter(value === "ALL" ? "" : (value as KnowledgeFileState));
						setPage(1);
					}}
					placeholder="All states"
					selectTriggerProps={{ className: "w-56" }}
					options={[
						{ value: "ALL", label: "All states" },
						...FILE_STATE_FILTER_OPTIONS,
					]}
				/>
			</div>

			{isLoading ? (
				<div className="flex flex-col gap-4">
					<Skeleton className="h-10 w-full" />
					<Skeleton className="h-64 w-full" />
				</div>
			) : files.length === 0 ? (
				<div className="rounded-xl border border-dashed border-gray-200 bg-white p-12 text-center">
					<Typography.T3 className="text-gray-500">
						No files yet. Drop files above to teach the AI.
					</Typography.T3>
				</div>
			) : (
				<>
					{uploads.pending.length > 0 && (
						<div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
							<Typography.T3 weight="medium" className="mb-3">
								Uploading...
							</Typography.T3>
							<div className="space-y-2">
								{uploads.pending.map((upload) => (
									<div key={upload.id} className="flex items-center justify-between">
										<div>
											<Typography.T3 weight="medium">
												{upload.file.name}
											</Typography.T3>
											<Typography.T5 className="text-gray-500">
												{formatBytes(upload.file.size)}
											</Typography.T5>
										</div>
										<div>
											{upload.status === "uploading" && (
												<Typography.T5 className="text-gray-500">
													Uploading… {upload.percent}%
												</Typography.T5>
											)}
											{upload.status === "failed" && (
												<div className="flex items-center gap-2">
													<Typography.T5 className="text-red-600">
														{upload.error}
													</Typography.T5>
													<Button
														variant="ghost"
														size="sm"
														onClick={() => uploads.retry(upload.id)}
													>
														Try again
													</Button>
													<Button
														variant="ghost"
														size="sm"
														onClick={() => uploads.dismiss(upload.id)}
													>
														Dismiss
													</Button>
												</div>
											)}
											{upload.status === "success" && (
												<Typography.T5 className="text-green-600">
													Uploaded
												</Typography.T5>
											)}
										</div>
									</div>
								))}
							</div>
						</div>
					)}
					<BaseTable
						data={files}
						columns={columns}
						getRowId={(row) => row.id}
						isPending={isLoading}
						emptyState={
							<Typography.T3 className="text-gray-500">
								No files yet. Drop files above to teach the AI.
							</Typography.T3>
						}
					/>

					{totalPages > 1 && (
						<div className="flex items-center justify-between">
							<Typography.T5 className="text-gray-500">
								Page {page} of {totalPages}
							</Typography.T5>
							<div className="flex gap-2">
								<Button
									variant="secondary"
									size="sm"
									onClick={() => setPage((p) => Math.max(1, p - 1))}
									disabled={page === 1}
								>
									Previous
								</Button>
								<Button
									variant="secondary"
									size="sm"
									onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
									disabled={page === totalPages}
								>
									Next
								</Button>
							</div>
						</div>
					)}
				</>
			)}

			{deleting && (
				<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
					<div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
						<Typography.T2 weight="semibold" className="mb-2">
							Delete this file?
						</Typography.T2>
						<Typography.T5 className="text-gray-500 mb-4">
							The AI stops using it within 60 seconds. The original is
							removed within 24 hours.
						</Typography.T5>
						<div className="flex gap-2 justify-end">
							<Button
								variant="secondary"
								onClick={() => setDeleting(null)}
							>
								Cancel
							</Button>
							<Button
								variant="alert"
								onClick={confirmDelete}
								disabled={deleteMutation.isPending}
							>
								Delete
							</Button>
						</div>
					</div>
				</div>
			)}
		</div>
	);
}