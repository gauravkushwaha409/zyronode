import { Checkbox, Icon, Typography } from "@package/ui";
import { cn } from "@package/ui/lib/utils";
import {
	conversationCount,
	conversationsToDelete,
	customInboxCount,
} from "../../helpers/downgrade-deletion";
import type { DowngradeDeletionImpact } from "../../types/subscription.types";

interface ImpactRow {
	key: string;
	count: number;
	label: string;
	note: string;
	danger: boolean;
}

function impactRows(impact: DowngradeDeletionImpact): ImpactRow[] {
	return [
		{
			key: "spam",
			count: impact.spam_conversations_to_delete,
			label: "Spam conversations",
			note: "permanently deleted",
			danger: true,
		},
		{
			key: "archived",
			count: impact.archived_conversations_to_delete,
			label: "Archived conversations",
			note: "permanently deleted",
			danger: true,
		},
		{
			key: "moved",
			count: impact.conversations_moving_to_general,
			label: "Escalated and custom inbox conversations",
			note: "moved to General",
			danger: false,
		},
		{
			key: "custom",
			count: impact.custom_inboxes_to_remove,
			label: "Custom inboxes",
			note: "removed",
			danger: false,
		},
	];
}

function ImpactList({ impact }: { impact: DowngradeDeletionImpact }) {
	return (
		<ul className="flex flex-col gap-2">
			{impactRows(impact).map((row) => (
				<li key={row.key} className="flex items-center gap-3">
					<span
						className={cn(
							"w-10 text-right text-lg font-semibold tabular-nums",
							row.danger ? "text-alert-600" : "text-gray-800",
						)}
					>
						{row.count}
					</span>
					<Typography.T3 className="text-gray-800">{row.label}</Typography.T3>
					<span
						className={cn(
							"ml-auto shrink-0 rounded px-1.5 py-0.5 text-xs font-medium",
							row.danger
								? "bg-alert-25 text-alert-600"
								: "bg-gray-fill-50 text-gray-600",
						)}
					>
						{row.note}
					</span>
				</li>
			))}
		</ul>
	);
}

interface DowngradeDeletionWarningProps {
	impact: DowngradeDeletionImpact;
	/** The date the downgrade applies, already formatted. */
	effectiveAt: string | null;
	acknowledged: boolean;
	onAcknowledgedChange: (acknowledged: boolean) => void;
}

/**
 * The red permanent-deletion banner of a downgrade to Free that would delete
 * Spam or Archived conversations, with the one acknowledgement that enables
 * "Schedule Downgrade" (CHATBOQ-2070, variant A).
 */
export function DowngradeDeletionWarning({
	impact,
	effectiveAt,
	acknowledged,
	onAcknowledgedChange,
}: DowngradeDeletionWarningProps) {
	const total = conversationsToDelete(impact);
	return (
		<div
			role="alert"
			className="flex flex-col gap-3 rounded-lg border-2 border-alert-500 bg-alert-25 p-4"
		>
			<div className="flex items-center gap-2 text-alert-600">
				<Icon name="alert" size={20} />
				<Typography.T2 weight="semibold">
					Spam and Archived conversations will be permanently deleted
				</Typography.T2>
			</div>
			<Typography.T3 className="text-gray-800">
				This cannot be undone and deleted conversations cannot be restored.
			</Typography.T3>
			<div className="rounded-md bg-white-base p-3">
				<ImpactList impact={impact} />
			</div>
			<Typography.T4 className="text-gray-600">
				Deletion happens on <b>{effectiveAt ?? "the date the downgrade applies"}</b>
				, not today. If you cancel the scheduled downgrade before then, everything
				is kept.
			</Typography.T4>
			<label
				htmlFor="downgrade-data-deletion-ack"
				className="flex cursor-pointer items-start gap-2.5"
			>
				<Checkbox
					id="downgrade-data-deletion-ack"
					checked={acknowledged}
					onCheckedChange={(checked) => onAcknowledgedChange(checked === true)}
					className="mt-0.5 size-5"
				/>
				<Typography.T3 weight="medium" className="text-gray-900">
					I understand that {conversationCount(total)} in Spam and Archived will be
					permanently deleted.
				</Typography.T3>
			</label>
		</div>
	);
}

/**
 * A downgrade to Free with nothing to delete still moves conversations and
 * removes custom inboxes: said plainly, with no warning and no checkbox.
 */
export function DowngradeMoveNotice({
	impact,
}: {
	impact: DowngradeDeletionImpact;
}) {
	const parts: string[] = [];
	if (impact.conversations_moving_to_general > 0) {
		parts.push(
			`${conversationCount(impact.conversations_moving_to_general)} will move to General`,
		);
	}
	if (impact.custom_inboxes_to_remove > 0) {
		parts.push(`${customInboxCount(impact.custom_inboxes_to_remove)} removed`);
	}
	if (parts.length === 0) return null;
	return (
		<Typography.T4 className="rounded-lg bg-gray-fill-50 px-4 py-3 text-gray-700">
			On the Free plan {parts.join(" and ")}. Nothing is deleted.
		</Typography.T4>
	);
}
