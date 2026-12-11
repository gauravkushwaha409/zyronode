import { useCardSetupReturn } from "../../hooks/custom/use-card-setup-return";
import { usePaymentMethodSetupRedirect } from "../../hooks/custom/use-payment-method-setup-redirect";
import {
	useScheduleSwitchToMonthlyDialog,
	useSwitchToAnnualDialog,
} from "../../hooks/dialog/use-subscription-dialog";
import { AddCardDialog } from "./add-card-dialog";
import { CancelCheckoutAttemptDialog } from "./cancel-checkout-attempt-dialog";
import { ManagePaymentDialog } from "./manage-payment-dialog";
import { ReactivateSubscriptionDialog } from "./reactivate-subscription-dialog";
import { RetryPaymentDialog } from "./retry-payment-dialog";
import { ScheduleSwitchToMonthlyDialog } from "./schedule-switch-to-monthly-dialog";
import { SubscriptionCancelDialog } from "./subscription-cancel-dialog";
import { SubscriptionCancelFormDialog } from "./subscription-cancel-from-dialog";
import { SwitchToAnnualDialog } from "./switch-to-annual-dialog";
import { UpcomingInvoiceDialog } from "./upcoming-invoice-dialog";

export function RenderSubscriptionDialog() {
	usePaymentMethodSetupRedirect();
	useCardSetupReturn();

	const { isOpen: isSwitchToAnnualOpen } = useSwitchToAnnualDialog();
	const { isOpen: isSwitchToMonthlyOpen } = useScheduleSwitchToMonthlyDialog();

	return (
		<>
			<CancelCheckoutAttemptDialog />
			<SubscriptionCancelFormDialog />
			<SubscriptionCancelDialog />
			<ReactivateSubscriptionDialog />
			<ManagePaymentDialog />
			<AddCardDialog />
			<UpcomingInvoiceDialog />
			<RetryPaymentDialog />
			{isSwitchToAnnualOpen && <SwitchToAnnualDialog />}
			{isSwitchToMonthlyOpen && <ScheduleSwitchToMonthlyDialog />}
		</>
	);
}
