import { useState, useCallback, useRef } from "react";
import { useUploadKnowledgeFileMutation } from "./use-knowledge-mutations";

export interface PendingUpload {
	id: string;
	file: File;
	percent: number;
	status: "uploading" | "failed" | "success";
	error?: string;
}

const MAX_FILES_PER_DROP = 20;
const ACCEPTED_EXTENSIONS = [".pdf", ".docx", ".txt", ".md", ".csv"];

function getFileExtension(filename: string): string {
	const lastDot = filename.lastIndexOf(".");
	if (lastDot === -1) return "";
	return filename.slice(lastDot).toLowerCase();
}

function isAcceptedExtension(filename: string): boolean {
	return ACCEPTED_EXTENSIONS.includes(getFileExtension(filename));
}

export function useKnowledgeFileUploads(organizationId: string) {
	const upload = useUploadKnowledgeFileMutation(organizationId);
	const [pending, setPending] = useState<PendingUpload[]>([]);
	const [dropError, setDropError] = useState<string | null>(null);
	const counter = useRef(0);

	const patch = useCallback((id: string, change: Partial<PendingUpload>) => {
		setPending((prev) =>
			prev.map((item) => (item.id === id ? { ...item, ...change } : item)),
		);
	}, []);

	const remove = useCallback((id: string) => {
		setPending((prev) => prev.filter((item) => item.id !== id));
	}, []);

	const send = useCallback(
		async (item: PendingUpload) => {
			patch(item.id, { status: "uploading", percent: 0 });

			try {
				await upload.mutateAsync({
					file: item.file,
					onProgress: (percent) => patch(item.id, { percent }),
				});
				patch(item.id, { status: "success" });
				// Remove after a short delay so user sees success
				setTimeout(() => remove(item.id), 1000);
			} catch (error) {
				const message =
					error instanceof Error ? error.message : "Upload failed";
				patch(item.id, { status: "failed", error: message });
			}
		},
		[upload, patch, remove],
	);

	const addFiles = useCallback(
		(files: File[]) => {
			setDropError(null);

			if (files.length > MAX_FILES_PER_DROP) {
				setDropError(
					`You can upload up to ${MAX_FILES_PER_DROP} files at a time.`,
				);
				return;
			}

			const accepted: PendingUpload[] = [];
			const rejected: string[] = [];

			for (const file of files) {
				if (!isAcceptedExtension(file.name)) {
					rejected.push(file.name);
					continue;
				}

				counter.current += 1;
				accepted.push({
					id: `upload-${counter.current}`,
					file,
					percent: 0,
					status: "uploading",
				});
			}

			if (rejected.length > 0) {
				setDropError(
					`Rejected files: ${rejected.join(", ")}. Only PDF, DOCX, TXT, MD, and CSV are allowed.`,
				);
			}

			if (accepted.length > 0) {
				setPending((prev) => [...prev, ...accepted]);
				// Start uploads in parallel
				accepted.forEach((item) => void send(item));
			}
		},
		[send],
	);

	const retry = useCallback(
		(id: string) => {
			const item = pending.find((p) => p.id === id);
			if (item) {
				void send(item);
			}
		},
		[pending, send],
	);

	const dismiss = useCallback(
		(id: string) => {
			remove(id);
		},
		[remove],
	);

	const clearDropError = useCallback(() => {
		setDropError(null);
	}, []);

	return {
		pending,
		dropError,
		addFiles,
		retry,
		dismiss,
		clearDropError,
	};
}