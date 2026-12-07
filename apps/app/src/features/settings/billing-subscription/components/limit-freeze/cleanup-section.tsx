import {
	Alert,
	Button,
	Checkbox,
	Progress,
	Skeleton,
	Typography,
	toast,
} from "@package/ui";
import { useState } from "react";
import {
	asFreezableLimitKey,
	FREEZABLE_LIMIT_COPY,
	overBy,
	overLimitLabel,
} from "../../helpers/over-limit";
import {
	type CleanupCandidates,
	useArticleCandidates,
	useCustomInboxCandidates,
	useMemberCandidates,
	useOpenTicketCandidates,
	useWebsiteCandidates,
} from "../../hooks/custom/use-cleanup-candidates";
import { useRemoveOverLimitItemsMutation } from "../../hooks/mutation/use-remove-over-limit-items.mutation";
import type {
	FreezableLimitKey,
	OverLimitEntry,
} from "../../types/over-limit.types";

/** What removing one item means, per limit, under its list. */
const REMOVAL_NOTE: Record<FreezableLimitKey, string> = {
	agents:
		"Deactivated members can't sign in to this workspace. Their open chats go back to the unassigned queue.",
	knowledge_articles_limit: "Deleted articles are no longer used by the AI.",
	tickets: "Closing a ticket keeps its history.",
	websites: "The widget stops loading on a removed website.",
	custom_inboxes:
		"Only deleting an inbox frees a slot. Its conversations move to General.",
};

const CANDIDATE_HOOKS: Record<FreezableLimitKey, () => CleanupCandidates> = {
	agents: useMemberCandidates,
	knowledge_articles_limit: useArticleCandidates,
	tickets: useOpenTicketCandidates,
	websites: useWebsiteCandidates,
	custom_inboxes: useCustomInboxCandidates,
};

function UsageHeader({ entry }: { entry: OverLimitEntry }) {
	const label = overLimitLabel(entry.key);
	const percent =
		entry.used === 0 ? 0 : Math.min(100, (entry.limit / entry.used) * 100);
	return (
		<div className="flex flex-col gap-2">
			<div className="flex items-center justify-between gap-3">
				<Typography.T3 weight="medium" className="text-gray-950">
					{label}
				</Typography.T3>
				<Typography.T5 weight="medium" className="text-alert-600">
					{entry.used.toLocaleString("en-US")} used of{" "}
					{entry.limit.toLocaleString("en-US")} allowed
				</Typography.T5>
			</div>
			{/* The share of current usage the plan allows: full means it fits. */}
			<Progress
				value={percent}
				aria-label={`${label}: ${entry.limit} allowed of ${entry.used} used`}
				className="h-2 bg-alert-100 **:data-[slot=progress-indicator]:bg-gray-400"
			/>
			<Typography.T5 className="text-gray-500">
				Remove {overBy(entry).toLocaleString("en-US")} to fit your plan.
			</Typography.T5>
		</div>
	);
}

/** The selectable list and the removal for one freezable limit. */
function CleanupList({
	limitKey,
	entry,
}: {
	limitKey: FreezableLimitKey;
	entry: OverLimitEntry;
}) {
	const useCandidates = CANDIDATE_HOOKS[limitKey];
	const candidates = useCandidates();
	const removeItems = useRemoveOverLimitItemsMutation();
	const [selected, setSelected] = useState<Set<string>>(new Set());
	const copy = FREEZABLE_LIMIT_COPY[limitKey];
	const needed = overBy(entry);

	const toggle = (id: string, checked: boolean) =>
		setSelected((previous) => {
			const next = new Set(previous);
			if (checked) next.add(id);
			else next.delete(id);
			return next;
		});

	const removeSelected = () => {
		removeItems.mutate(
			{ key: limitKey, ids: [...selected] },
			{
				onSuccess: (result) => {
					setSelected(new Set());
					if (result.failed === 0) {
						toast.success(
							`${result.removed} ${result.removed === 1 ? "item" : copy.items} removed`,
						);
						return;
					}
					toast.error(
						`${result.failed} of ${result.failed + result.removed} could not be removed`,
						result.firstError ? { description: result.firstError } : undefined,
					);
				},
			},
		);
	};

	if (candidates.isPending) {
		return <Skeleton className="h-24 w-full" />;
	}
	if (candidates.isError) {
		return (
			<Alert
				level="error"
				title={`Could not load your ${copy.items}`}
				description="Reload the page to try again."
			/>
		);
	}

	return (
		<div className="flex flex-col gap-3">
			<ul className="flex max-h-72 flex-col overflow-y-auto rounded-lg border border-gray-200">
				{candidates.items.length === 0 && (
					<li className="px-4 py-3">
						<Typography.T4 className="text-gray-500">
							Nothing to remove here.
						</Typography.T4>
					</li>
				)}
				{candidates.items.map((item) => {
					const id = `cleanup-${limitKey}-${item.id}`;
					return (
						<li
							key={item.id}
							className="flex items-center gap-3 border-b border-gray-100 px-4 py-2.5 last:border-b-0"
						>
							<Checkbox
								id={id}
								checked={selected.has(item.id)}
								disabled={removeItems.isPending}
								onCheckedChange={(value) => toggle(item.id, value === true)}
							/>
							<label htmlFor={id} className="flex min-w-0 flex-col">
								<Typography.T4 className="truncate text-gray-950">
									{item.title}
								</Typography.T4>
								{item.subtitle && (
									<Typography.T5 className="truncate text-gray-500">
										{item.subtitle}
									</Typography.T5>
								)}
							</label>
						</li>
					);
				})}
			</ul>
			{candidates.hasMore && (
				<Typography.T5 className="text-gray-500">
					Showing the first 100. More appear once these are removed.
				</Typography.T5>
			)}
			<Typography.T5 className="text-gray-500">
				{REMOVAL_NOTE[limitKey]}
			</Typography.T5>
			<div className="flex items-center justify-between gap-3">
				<Typography.T5 className="text-gray-700">
					{selected.size} of {needed} needed selected
				</Typography.T5>
				<Button
					variant="alert"
					className="w-fit"
					disabled={selected.size === 0 || removeItems.isPending}
					isPending={removeItems.isPending}
					pendingText="Removing..."
					onClick={removeSelected}
				>
					{copy.action} selected
				</Button>
			</div>
		</div>
	);
}

/** One over limit on the cleanup screen: used vs allowed, then its list. */
export function CleanupSection({ entry }: { entry: OverLimitEntry }) {
	const limitKey = asFreezableLimitKey(entry.key);
	return (
		<section className="flex flex-col gap-4 rounded-lg border border-gray-200 p-5">
			<UsageHeader entry={entry} />
			{limitKey && <CleanupList limitKey={limitKey} entry={entry} />}
		</section>
	);
}
