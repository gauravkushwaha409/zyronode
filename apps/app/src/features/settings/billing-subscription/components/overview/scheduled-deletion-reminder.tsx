import { Button, Icon, Typography } from "@package/ui";

interface ScheduledDeletionReminderProps {
	/** The date the scheduled downgrade applies, already formatted. */
	deletionDate: string | null;
	/** Cancelling needs Manage billing: without it the reminder only informs. */
	canCancel: boolean;
	isCancelling: boolean;
	onCancel: () => void;
}

/**
 * Shown on the current subscription while a downgrade to Free that the owner
 * agreed would delete data is scheduled (CHATBOQ-2070). Nothing is deleted
 * before the date, and cancelling the downgrade keeps everything.
 */
export function ScheduledDeletionReminder({
	deletionDate,
	canCancel,
	isCancelling,
	onCancel,
}: ScheduledDeletionReminderProps) {
	return (
		<div
			role="alert"
			className="flex items-start justify-between gap-4 rounded-lg border border-alert-500 bg-alert-25 p-4"
		>
			<div className="flex items-start gap-2 text-alert-600">
				<Icon name="alert" size={20} className="mt-0.5 shrink-0" />
				<div className="flex flex-col gap-1">
					<Typography.T3 weight="semibold">
						Spam and Archived conversations will be permanently deleted
						{deletionDate ? ` on ${deletionDate}` : " when the downgrade applies"}
					</Typography.T3>
					<Typography.T4 className="text-gray-700">
						Cancel the scheduled downgrade before then to keep everything.
					</Typography.T4>
				</div>
			</div>
			{canCancel && (
				<Button
					variant="secondary"
					className="w-fit shrink-0"
					isPending={isCancelling}
					onClick={onCancel}
				>
					<Typography.T5 weight="medium">Cancel Downgrade</Typography.T5>
				</Button>
			)}
		</div>
	);
}
