import type { StorageBreakdown, UsageRow } from "../types/usage.types";

export const STORAGE_USAGE_KEY = "storage_mb";

const MB = 1024 * 1024;
const GB = 1024 * MB;

/** Bytes as MB below 1 GB, GB from there. */
export function formatStorageBytes(bytes: number) {
	if (bytes <= 0) return "0 MB";
	if (bytes >= GB) {
		const gb = bytes / GB;
		return `${gb >= 10 ? Math.round(gb) : Number(gb.toFixed(1))} GB`;
	}
	const mb = bytes / MB;
	if (mb < 0.1) return "< 0.1 MB";
	return `${mb >= 10 ? Math.round(mb) : Number(mb.toFixed(1))} MB`;
}

export const STORAGE_CATEGORIES: {
	key: keyof StorageBreakdown;
	label: string;
	color: string;
}[] = [
	{ key: "attachments", label: "Attachments", color: "bg-info-primary" },
	{ key: "knowledge", label: "Knowledge", color: "bg-magenta-primary" },
	{ key: "recordings", label: "Recordings", color: "bg-cyan-primary" },
	{ key: "sounds", label: "Sounds", color: "bg-orange-primary" },
];

export type StorageSegment = (typeof STORAGE_CATEGORIES)[number] & {
	bytes: number;
	/** Share of the bar width, 0-100. */
	width: number;
};

/**
 * Bar segments for a storage row. The bar spans the limit, or the used total
 * when that is larger (over limit) or there is no limit (unlimited).
 */
export function storageSegments(row: UsageRow): StorageSegment[] {
	const breakdown = row.breakdown;
	if (!breakdown) return [];
	const base = Math.max(row.used ?? 0, row.unlimited ? 0 : (row.limit ?? 0));
	return STORAGE_CATEGORIES.map((category) => {
		const bytes = breakdown[category.key];
		return {
			...category,
			bytes,
			width: base > 0 ? (bytes / base) * 100 : 0,
		};
	});
}

/**
 * The storage row narrowed to one category (the Sources screen's knowledge
 * row): that category's bytes as used, against the same plan limit, with a
 * breakdown holding only that category. `over_limit` stays the workspace's.
 */
export function storageCategoryRow(
	row: UsageRow,
	key: keyof StorageBreakdown,
): UsageRow {
	const bytes = row.breakdown?.[key] ?? 0;
	return {
		...row,
		used: bytes,
		breakdown: {
			attachments: 0,
			knowledge: 0,
			recordings: 0,
			sounds: 0,
			[key]: bytes,
		},
	};
}

/**
 * Whole percent of the limit used; null only when unlimited. A 0 limit is a
 * finite allowance that is already full, so it reads as 100%.
 */
export function storagePercent(row: UsageRow) {
	if (row.unlimited || row.limit === null) return null;
	if (row.limit === 0) return 100;
	return Math.round(((row.used ?? 0) / row.limit) * 100);
}
