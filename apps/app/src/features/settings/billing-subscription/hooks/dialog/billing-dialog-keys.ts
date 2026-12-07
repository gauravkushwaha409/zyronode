import { useDialogStore } from "@/stores/use-dialog-open.store";

/**
 * Keys of the workspace billing dialogs (the dialog store is global and some
 * entries persist). Closed together when the member loses Manage billing, so
 * no change control stays on screen (see BillingAccessGate).
 */
export const BILLING_DIALOG_KEY = {
	SUBSCRIPTION_CANCEL: "subscription-cancel-dialog",
	SUBSCRIPTION_CANCEL_FORM: "subscription-cancel-form-dialog",
	REACTIVATE_SUBSCRIPTION: "reactivate-subscription-dialog",
	UPCOMING_INVOICE: "upcoming-invoice-dialog",
	RETRY_PAYMENT: "retry-payment-dialog",
	MANAGE_PAYMENT: "manage-payment-dialog",
	ADD_CARD: "add-card-dialog",
	UPGRADE_REVIEW: "upgrade-review-dialog",
	DOWNGRADE_REVIEW: "downgrade-review-dialog",
	SWITCH_TO_ANNUAL: "switch-to-annual-dialog",
	SCHEDULE_SWITCH_TO_MONTHLY: "schedule-switch-to-monthly-dialog",
	CANCEL_CHECKOUT_ATTEMPT: "cancel-checkout-attempt-dialog",
} as const;

export const BILLING_DIALOG_KEYS: readonly string[] =
	Object.values(BILLING_DIALOG_KEY);

/** Closes every open billing dialog (and clears its persisted state). */
export function closeBillingDialogs(): void {
	const { isOpen, closeDialog } = useDialogStore.getState();
	for (const key of BILLING_DIALOG_KEYS) {
		if (isOpen(key)) closeDialog(key);
	}
}
