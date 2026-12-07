import type { BillingPlan } from "../types/plan.types";
import { formatStorageBytes, STORAGE_USAGE_KEY } from "./storage-usage";

/** "100000" -> "100k", "5000000" -> "5M" -- whole units only (every seeded
 * allowance is a round number), matching the Figma copy's style. */
export function formatCompact(value: number): string {
	if (value >= 1_000_000 && value % 1_000_000 === 0) {
		return `${value / 1_000_000}M`;
	}
	if (value >= 1_000 && value % 1_000 === 0) {
		return `${value / 1_000}k`;
	}
	return value.toLocaleString("en-US");
}

function planLimit(plan: BillingPlan, featureKey: string) {
	return plan.limits.find((limit) => limit.feature_key === featureKey);
}

export interface DowngradeChange {
	key: string;
	text: string;
}

/** What changes on the new plan, Figma's fixed set and phrasing (CI-405):
 * only shown when the new plan actually has a finite value for that
 * dimension -- an unlimited/unconfigured one isn't a restriction. Storage is
 * only listed when the workspace already uses more (bytes, from the usage
 * `storage_mb` row) than the new plan allows (MB); the downgrade still goes
 * ahead, uploads are just refused until usage is back under. */
export function describeDowngradeChanges(
	selectedPlan: BillingPlan,
	storageUsedBytes?: number | null,
): DowngradeChange[] {
	const changes: DowngradeChange[] = [];

	const agents = planLimit(selectedPlan, "agents");
	if (agents && !agents.is_unlimited && agents.limit_value !== null) {
		changes.push({
			key: "agents",
			text: `Agent seats drop to ${agents.limit_value?.toLocaleString("en-US")}`,
		});
	}

	const conversations = planLimit(selectedPlan, "conversations_monthly");
	if (
		conversations &&
		!conversations.is_unlimited &&
		conversations.limit_value !== null
	) {
		changes.push({
			key: "conversations_monthly",
			text: `Conversations capped at ${conversations.limit_value?.toLocaleString("en-US")} / mo`,
		});
	}

	if (selectedPlan.ai_token_allowance !== null) {
		changes.push({
			key: "ai_token_allowance",
			text: `AI tokens reduced to ${formatCompact(selectedPlan.ai_token_allowance)} / mo`,
		});
	}

	const storage = planLimit(selectedPlan, STORAGE_USAGE_KEY);
	if (
		storage &&
		!storage.is_unlimited &&
		storage.limit_value !== null &&
		storageUsedBytes != null
	) {
		const limitBytes = storage.limit_value * 1024 * 1024;
		if (storageUsedBytes > limitBytes) {
			changes.push({
				key: STORAGE_USAGE_KEY,
				text: `Uploads will be refused until storage is under ${formatStorageBytes(limitBytes)}. No files are deleted.`,
			});
		}
	}

	return changes;
}
