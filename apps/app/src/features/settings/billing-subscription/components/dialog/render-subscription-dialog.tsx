import { useCardSetupReturn } from "../../hooks/custom/use-card-setup-return";
import { usePaymentMethodSetupRedirect } from "../../hooks/custom/use-payment-method-setup-redirect";
import { AddCardDialog } from "./add-card-dialog";
import { ApplyCouponDialog } from "./apply-coupon-dialog";
import { BuyTokenPackDialog } from "./buy-token-pack-dialog";
import { CancelCheckoutAttemptDialog } from "./cancel-checkout-attempt-dialog";
import { ManagePaymentDialog } from "./manage-payment-dialog";
import { ReactivateSubscriptionDialog } from "./reactivate-subscription-dialog";
import { RemoveCouponDialog } from "./remove-coupon-dialog";
import { RetryPaymentDialog } from "./retry-payment-dialog";
import { ScheduleSwitchToMonthlyDialog } from "./schedule-switch-to-monthly-dialog";
import { SubscriptionCancelDialog } from "./subscription-cancel-dialog";
import { SubscriptionCancelFormDialog } from "./subscription-cancel-from-dialog";
import { SwitchToAnnualDialog } from "./switch-to-annual-dialog";
import { UpcomingInvoiceDialog } from "./upcoming-invoice-dialog";

export function RenderSubscriptionDialog() {
	// Stripe redirects back to whichever billing-subscription page the user
	// started the hosted card-setup session from (see
	// buildPaymentMethodSetupRedirectUrls) -- this is the shared mount point
	// for every page under that section, so it's the right place to catch
	// the return and confirm the setup regardless of which tab is active.
	usePaymentMethodSetupRedirect();
	// And the return from a redirect during an in-app card setup.
	useCardSetupReturn();

	return (
		<>
			<BuyTokenPackDialog />
			<CancelCheckoutAttemptDialog />
			<SubscriptionCancelFormDialog />
			<SubscriptionCancelDialog />
			<ReactivateSubscriptionDialog />
			<ManagePaymentDialog />
			<AddCardDialog />
			<UpcomingInvoiceDialog />
			<RetryPaymentDialog />
			<SwitchToAnnualDialog />
			<ScheduleSwitchToMonthlyDialog />
			<ApplyCouponDialog />
			<RemoveCouponDialog />
		</>
	);
}
