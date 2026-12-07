import { Badge, Button, DialogWrapper, Typography } from "@package/ui";
import { useReactivateSubscriptionDialog } from "../../hooks/dialog/use-subscription-dialog";
import { useResumeSubscriptionMutation } from "../../hooks/mutation/use-resume-subscription.mutation";
import { useCurrentSubscription } from "../../hooks/query/use-current-subscription.query";

function formatDate(value: string | null) {
	if (!value) return null;
	return new Date(value).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric",
	});
}

export function ReactivateSubscriptionDialog() {
	const reactivateDialog = useReactivateSubscriptionDialog();
	const { data } = useCurrentSubscription();
	const resumeSubscription = useResumeSubscriptionMutation();

	const periodEnd = formatDate(data?.data?.data?.current_period_end ?? null);

	return (
		<DialogWrapper
			open={reactivateDialog.isOpen}
			onOpenChange={reactivateDialog.close}
			title="Reactivate subscription?"
			description={
				periodEnd
					? `Changed your mind? You can resume the plan any time before ${periodEnd} with no new setup.`
					: "Changed your mind? You can resume the plan any time before your access ends, with no new setup."
			}
			size="sm"
			footer={
				<div className="w-full grid grid-cols-2 gap-4">
					<Button variant="secondary" onClick={reactivateDialog.close}>
						Not Now
					</Button>
					<Button
						variant="default"
						disabled={resumeSubscription.isPending}
						isPending={resumeSubscription.isPending}
						onClick={() => {
							resumeSubscription.mutate(undefined, {
								onSuccess: () => reactivateDialog.close(),
							});
						}}
					>
						Confirm Resume
					</Button>
				</div>
			}
		>
			<div className="flex flex-col gap-4 p-6">
				<div className="flex items-center gap-2 w-full justify-between border border-gray-100 bg-gray-50 rounded-[6px] px-4 py-3.5">
					<Typography.T5 className="text-gray-500">
						Cancellation Scheduled Date
					</Typography.T5>
					<Badge className="flex items-center gap-1">
						<span className="h-1 w-1 bg-gray-800 rounded-full" />
						<Typography.T3 className="text-gray-800 font-medium">
							{periodEnd ?? "—"}
						</Typography.T3>
					</Badge>
				</div>
				<Typography.T2 className="text-gray-700 font-medium">
					Your subscription will continue automatically
					{periodEnd ? ` and renew on ${periodEnd}` : ""}. Your saved payment method
					in Stripe will be charged as usual.
				</Typography.T2>
			</div>
		</DialogWrapper>
	);
}
