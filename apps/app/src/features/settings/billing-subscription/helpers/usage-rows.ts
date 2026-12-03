import type { UsageRow } from "../types/usage.types";
import { STORAGE_USAGE_KEY } from "./storage-usage";

/**
 * The rows of "Current usage", in display order, labelled by key. `info`
 * rows show a count only (no limit, no bar). A key the server does not send
 * (older API) simply has no row.
 */
export const USAGE_CARD_ROWS: { key: string; label: string; info?: true }[] = [
	{ key: "agents", label: "Team members" },
	{ key: "websites", label: "Websites" },
	{ key: "tickets", label: "Open tickets" },
	{ key: STORAGE_USAGE_KEY, label: "Storage" },
	{ key: "knowledge_articles_limit", label: "Knowledge articles" },
	{ key: "custom_inboxes", label: "Custom inboxes" },
	{ key: "visitors", label: "Visitors this month" },
	{ key: "conversations", label: "Conversations", info: true },
	{ key: "campaign_emails_daily", label: "Campaign emails today" },
	{ key: "file_shares", label: "Shared files per conversation" },
	{ key: "log_retention_days", label: "Log retention" },
];

/** From this share of a limit a usage bar turns amber. */
export const USAGE_WARNING_PERCENT = 80;
/** From this share of a limit a usage bar turns red. */
export const USAGE_LIMIT_PERCENT = 100;

export type UsageBand = "normal" | "warning" | "limit";

/**
 * Whole percent of the limit used; null when the row has no bar (unlimited,
 * or no single usage figure). A 0 limit is already full, so it reads 100%.
 */
export function usagePercent(row: UsageRow): number | null {
	if (row.unlimited || row.limit === null || row.used === null) return null;
	if (row.limit === 0) return 100;
	return Math.round((row.used / row.limit) * 100);
}

/** Amber from 80% of the limit, red at 100% or over it. */
export function usageBand(row: UsageRow): UsageBand {
	const percent = usagePercent(row);
	if (row.over_limit || (percent !== null && percent >= USAGE_LIMIT_PERCENT)) {
		return "limit";
	}
	if (percent !== null && percent >= USAGE_WARNING_PERCENT) return "warning";
	return "normal";
}

const count = (value: number) => value.toLocaleString("en-US");

export type UsageRowDisplay =
	/** A used / max bar. */
	| { type: "bar"; used: number; limit: number; percent: number }
	/** A figure with no bar. */
	| { type: "text"; text: string };

/**
 * How a usage row reads: a bar for a limit with a usage figure, "Unlimited"
 * without a limit, "N days" for log retention, "Up to N per chat" for files
 * per conversation, and the count alone for an info row.
 */
export function usageRowDisplay(row: UsageRow, info = false): UsageRowDisplay {
	if (info) return { type: "text", text: count(row.used ?? 0) };
	if (row.unlimited || row.limit === null) {
		return { type: "text", text: "Unlimited" };
	}
	if (row.kind === "retention") {
		return {
			type: "text",
			text: `${count(row.limit)} ${row.limit === 1 ? "day" : "days"}`,
		};
	}
	if (row.kind === "per_conversation") {
		return { type: "text", text: `Up to ${count(row.limit)} per chat` };
	}
	const percent = usagePercent(row);
	if (row.used === null || percent === null) {
		return { type: "text", text: count(row.limit) };
	}
	return { type: "bar", used: row.used, limit: row.limit, percent };
}
