import { Badge, Button, DialogWrapper, Typography } from "@package/ui";
import {
	useSubscriptionCancelDialog,
	useSubscriptionCancelFormDialog,
} from "../../hooks/dialog/use-subscription-dialog";
import { useCurrentSubscription } from "../../hooks/query/use-current-subscription.query";

function formatDate(value: string | null) {
	if (!value) return null;
	return new Date(value).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric",
	});
}

export function SubscriptionCancelDialog() {
	const cancelDialog = useSubscriptionCancelDialog();
	const cancelFormDialog = useSubscriptionCancelFormDialog();
	const { data } = useCurrentSubscription();
	const accessUntil = formatDate(data?.data?.data?.current_period_end ?? null);

	function handleContinue() {
		cancelDialog.close();
		cancelFormDialog.open();
	}
	function handleClose() {
		cancelDialog.close();
	}
	return (
		<DialogWrapper
			open={cancelDialog.isOpen}
			onOpenChange={cancelDialog.close}
			title="Cancel your subscription?"
			description="This schedules cancellation at the end of your billing period."
			size="sm"
			footer={
				<div className="w-full grid grid-cols-2 gap-4">
					<Button variant="secondary" onClick={handleClose}>
						Keep Plan
					</Button>
					<Button variant="alert" onClick={handleContinue}>
						Continue to Cancel
					</Button>
				</div>
			}
		>
			<div className="flex flex-col gap-4 p-6">
				<div className="flex items-center gap-2 w-full justify-between border border-gray-100 bg-gray-50 rounded-[6px] px-4 py-3.5">
					<Typography.T5 className="text-gray-500">Access until</Typography.T5>
					<Badge className="flex items-center gap-1">
						<span className="h-1 w-1 bg-gray-800 rounded-full" />
						<Typography.T3 className="text-gray-800 font-medium">
							{accessUntil ?? "—"}
						</Typography.T3>
					</Badge>
				</div>
				<Typography.T2 className="text-gray-700 font-medium">
					Your current plan stays fully active until that date — nothing is removed
					today. Your subscription does not renew after it.
				</Typography.T2>
			</div>
		</DialogWrapper>
	);
}
