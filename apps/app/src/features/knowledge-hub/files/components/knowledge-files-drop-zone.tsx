import { Button, Typography, useInputFile } from "@package/ui";
import { cn } from "@package/ui/lib/utils";
import { ACCEPTED_EXTENSIONS } from "../constants/knowledge-file.constants";

interface KnowledgeFilesDropZoneProps {
	onFiles: (files: File[]) => void;
}

export function KnowledgeFilesDropZone({
	onFiles,
}: KnowledgeFilesDropZoneProps) {
	const { getInputProps, getRootProps, isDragActive } = useInputFile({
		multiple: true,
		accept: ACCEPTED_EXTENSIONS.reduce(
			(acc, ext) => ({ ...acc, [ext]: [] }),
			{} as Record<string, string[]>,
		),
		onDrop: (acceptedFiles: File[]) => {
			if (acceptedFiles.length > 0) {
				onFiles(acceptedFiles);
			}
		},
	});

	return (
		<section
			{...getRootProps()}
			className={cn(
				"flex flex-col items-center gap-2 rounded-[12px] border-2 border-dashed p-8 text-center transition-colors",
				isDragActive
					? "border-primary-500 bg-primary-50"
					: "border-gray-200 hover:border-gray-300",
			)}
		>
			<input {...getInputProps()} />
			<Typography.T3 weight="medium" className="text-gray-900">
				Drop files here, or
			</Typography.T3>
			<Button variant="secondary" size="sm" className="w-auto" type="button">
				Choose files
			</Button>
			<Typography.T5 className="text-gray-500">
				PDF, DOCX, TXT, MD or CSV · up to 20 files per drop · 20 MB each
			</Typography.T5>
		</section>
	);
}