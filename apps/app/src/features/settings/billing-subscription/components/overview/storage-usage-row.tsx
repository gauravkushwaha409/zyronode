import { Typography } from "@package/ui";
import { cn } from "@package/ui/lib/utils";
import {
	formatStorageBytes,
	STORAGE_CATEGORIES,
	storageCategoryRow,
	storagePercent,
	storageSegments,
} from "../../helpers/storage-usage";
import { usageBand } from "../../helpers/usage-rows";
import type { StorageBreakdown, UsageRow } from "../../types/usage.types";

/**
 * The storage row of "Current usage": used of limit, one bar split by
 * category, and a legend. Unlimited plans show the used total only. With
 * `category`, the row shows that category's use against the plan limit
 * (one segment, no legend), as on the knowledge Sources screen.
 */
export function StorageUsageRow({
	row: workspaceRow,
	category,
}: {
	row: UsageRow;
	category?: keyof StorageBreakdown;
}) {
	const row = category
		? storageCategoryRow(workspaceRow, category)
		: workspaceRow;
	const label = category
		? `${STORAGE_CATEGORIES.find((c) => c.key === category)?.label ?? ""} storage`
		: "Storage";
	const percent = storagePercent(row);
	const segments = storageSegments(row).filter(
		(segment) => !category || segment.key === category,
	);
	const used = formatStorageBytes(row.used ?? 0);
	// Amber from 80% of the limit, red at 100%.
	const band = usageBand(row);
	const value =
		percent === null
			? `${used} used`
			: `${used} used of ${formatStorageBytes(row.limit ?? 0)} (${percent}%)`;

	return (
		<div className="flex flex-col gap-2">
			<div className="flex items-center justify-between gap-3">
				<Typography.T5 className="text-gray-500 font-medium">{label}</Typography.T5>
				<Typography.T6
					weight="medium"
					className={cn(
						"font-medium",
						band === "limit" && "text-alert-600",
						band === "warning" && "text-warning-600",
						band === "normal" && "text-gray-950",
					)}
				>
					{value}
				</Typography.T6>
			</div>
			<div
				role="img"
				aria-label={`${label}: ${value}`}
				className={cn(
					"flex h-2.75 w-full overflow-hidden rounded-full bg-gray-100",
					row.over_limit && "ring-1 ring-alert-500",
				)}
			>
				{segments.map((segment) => (
					<div
						key={segment.key}
						className={segment.color}
						style={{ width: `${segment.width}%` }}
						title={`${segment.label}: ${formatStorageBytes(segment.bytes)}`}
					/>
				))}
			</div>
			{!category && segments.length > 0 && (
				<ul className="flex flex-wrap gap-x-3 gap-y-1">
					{segments.map((segment) => (
						<li key={segment.key} className="flex items-center gap-1">
							<span
								aria-hidden="true"
								className={cn("size-2 shrink-0 rounded-full", segment.color)}
							/>
							<Typography.T6 className="text-gray-500">
								{segment.label} {formatStorageBytes(segment.bytes)}
							</Typography.T6>
						</li>
					))}
				</ul>
			)}
		</div>
	);
}
