import { Button, DialogWrapper, Typography, toast } from "@package/ui";
import { checkoutErrorMessage } from "../../helpers/checkout-errors";
import { useCancelCheckoutAttemptDialog } from "../../hooks/dialog/use-subscription-dialog";
import { useCancelCheckoutAttemptMutation } from "../../hooks/mutation/use-cancel-checkout-attempt.mutation";

export function CancelCheckoutAttemptDialog() {
	const { isOpen, close, dialogData } = useCancelCheckoutAttemptDialog();
	const cancelMutation = useCancelCheckoutAttemptMutation();

	if (!dialogData) return null;

	const { attemptUuid, planName } = dialogData;

	function handleClose() {
		cancelMutation.reset();
		close();
	}

	return (
		<DialogWrapper
			open={isOpen}
			onOpenChange={(open) => {
				if (!open && !cancelMutation.isPending) handleClose();
			}}
			title="Cancel this checkout?"
			description={`Your ${planName} checkout will be cancelled and nothing will be charged for it.`}
			size="sm"
			footer={
				<div className="grid w-full grid-cols-2 gap-4">
					<Button
						variant="secondary"
						disabled={cancelMutation.isPending}
						onClick={handleClose}
					>
						Keep checkout
					</Button>
					<Button
						variant="alert"
						isPending={cancelMutation.isPending}
						onClick={() =>
							cancelMutation.mutate(
								{ attempt_uuid: attemptUuid },
								{
									onSuccess: (response) => {
										// A payment that went through meanwhile is never
										// cancelled; say so instead of claiming it was.
										toast.success(
											response.data.data?.status === "succeeded"
												? "This payment already went through, so it was not cancelled."
												: "Checkout cancelled",
										);
										handleClose();
									},
								},
							)
						}
					>
						Cancel checkout
					</Button>
				</div>
			}
		>
			<div className="p-6">
				{cancelMutation.isError ? (
					<Typography.T4 role="alert" className="text-alert-500">
						{checkoutErrorMessage(cancelMutation.error)}
					</Typography.T4>
				) : (
					<Typography.T4 className="text-gray-500">
						You can start a new checkout any time from Choose plan.
					</Typography.T4>
				)}
			</div>
		</DialogWrapper>
	);
}
