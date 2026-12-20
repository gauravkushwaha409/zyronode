export const ACCEPTED_EXTENSIONS = [".pdf", ".docx", ".txt", ".md", ".csv"] as const;

export const FILES_PAGE_SIZE = 50;

export const FILE_STATE_FILTER_OPTIONS = [
	{ value: "WAITING_TO_INDEX", label: "Waiting to index" },
	{ value: "INDEXING", label: "Indexing…" },
	{ value: "INDEXED", label: "Indexed" },
	{ value: "COULDNT_READ", label: "Couldn't read" },
	{ value: "COULDNT_INDEX", label: "Couldn't index" },
	{ value: "EXCLUDED", label: "Excluded" },
] as const;