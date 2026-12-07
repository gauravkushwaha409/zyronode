import { FormWrapper } from "@package/form";
import { Button, DialogWrapper } from "@package/ui";
import { useSubscriptionCancelFormDialog } from "../../hooks/dialog/use-subscription-dialog";
import { useCancelSubscriptionForm } from "../../hooks/form-handler/use-cancel-subscription.form";
import { useCancelSubscriptionMutation } from "../../hooks/mutation/use-cancel-subscription.mutation";
import { CancelSubscriptionForm } from "../from/subscription-cancel-form";

const FORM_ID = "cancel-subscription-form";

export function SubscriptionCancelFormDialog() {
	const cancelFormDialog = useSubscriptionCancelFormDialog();

	const { form } = useCancelSubscriptionForm();
	const isValid = form.formState.isValid;
	const cancelSubscription = useCancelSubscriptionMutation();

	const handleSubmit = form.handleSubmit((values) => {
		const otherText = values.otherReason?.trim();
		cancelSubscription.mutate(
			{ reasons: values.reasons, other_text: otherText ? otherText : null },
			{
				onSuccess: () => {
					form.reset();
					cancelFormDialog.close();
				},
			},
		);
	});

	return (
		<DialogWrapper
			dialogHeaderProps={{
				className: "border-b border-b-gray-200",
			}}
			open={cancelFormDialog.isOpen}
			onOpenChange={cancelFormDialog.close}
			title="Cancel subscription"
			dialogContentProps={{
				position: "right-bottom",
				className: "h-full ",
			}}
			size="sm"
			footer={
				<div className="grid grid-cols-2 gap-4 w-full">
					<Button variant="secondary" onClick={cancelFormDialog.close}>
						Cancel
					</Button>
					<Button
						form={FORM_ID}
						type="submit"
						variant="alert"
						disabled={!isValid || cancelSubscription.isPending}
						isPending={cancelSubscription.isPending}
					>
						Cancel Subscription
					</Button>
				</div>
			}
		>
			<FormWrapper
				useFormMethods={form}
				formProps={{ onSubmit: handleSubmit, id: FORM_ID }}
			>
				<CancelSubscriptionForm />
			</FormWrapper>
		</DialogWrapper>
	);
}
