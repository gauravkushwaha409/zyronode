import { Button, DialogWrapper } from "@package/ui";
import { buildPaymentMethodSetupRedirectUrls } from "../../constants/payment-method-setup.constants";
import { useAddCardDialog } from "../../hooks/dialog/use-subscription-dialog";
import { useStartPaymentMethodSetupMutation } from "../../hooks/mutation/use-start-payment-method-setup.mutation";

/**
 * Starts Stripe-hosted card setup. Card details are collected and confirmed
 * entirely on Stripe's checkout page.
 */
export function AddCardDialog() {
	const dialog = useAddCardDialog();
	const startSetup = useStartPaymentMethodSetupMutation();

	return (
		<DialogWrapper
			dialogHeaderProps={{ className: "border-b border-b-gray-200" }}
			open={dialog.isOpen}
			onOpenChange={(open) => {
				if (!open) dialog.close();
			}}
			title="Add a card"
			description="Your card details go straight to Stripe and are never stored by Zyronode."
			size="sm"
		>
			<div className="flex flex-col gap-3 px-5 py-4">
				<p className="text-gray-600 text-sm">
					You’ll be redirected to Stripe to securely add your card.
				</p>
				{startSetup.isError && (
					<p className="text-alert-500 text-sm">We couldn't start card setup.</p>
				)}
				<Button
					variant="secondary"
					onClick={() =>
						startSetup.mutate(buildPaymentMethodSetupRedirectUrls("main"))
					}
					disabled={startSetup.isPending}
					isPending={startSetup.isPending}
					showLoading
				>
					Continue to Stripe
				</Button>
			</div>
		</DialogWrapper>
	);
}
