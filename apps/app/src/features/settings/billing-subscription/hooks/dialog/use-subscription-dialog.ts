import { useDialogOpen } from "@/stores/use-dialog-open.store";
import type { Invoice } from "../../types/billing-history.types";
import type { BillingPlan } from "../../types/plan.types";
import { BILLING_DIALOG_KEY } from "./billing-dialog-keys";

export function useSubscriptionCancelDialog() {
	return useDialogOpen({
		key: BILLING_DIALOG_KEY.SUBSCRIPTION_CANCEL,
	});
}

export function useSubscriptionCancelFormDialog() {
	return useDialogOpen({
		key: BILLING_DIALOG_KEY.SUBSCRIPTION_CANCEL_FORM,
	});
}

export function useReactivateSubscriptionDialog() {
	return useDialogOpen({
		key: BILLING_DIALOG_KEY.REACTIVATE_SUBSCRIPTION,
	});
}

export function useUpcomingInvoiceDialog() {
	return useDialogOpen({
		key: BILLING_DIALOG_KEY.UPCOMING_INVOICE,
	});
}

/**
 * The same invoice dialog, opened on a stored invoice (a Billing History
 * row). Opened without data it shows the upcoming invoice.
 */
export function useInvoiceDialog() {
	return useDialogOpen<{ invoice: Invoice }>({
		key: BILLING_DIALOG_KEY.UPCOMING_INVOICE,
	});
}

/** Retry payment of a failed / overdue invoice (CHATBOQ-2107). */
export function useRetryPaymentDialog() {
	return useDialogOpen<{ invoice: Invoice }>({
		key: BILLING_DIALOG_KEY.RETRY_PAYMENT,
	});
}

export function useManagePaymentDialog() {
	return useDialogOpen({
		key: BILLING_DIALOG_KEY.MANAGE_PAYMENT,
	});
}

export function useAddCardDialog() {
	return useDialogOpen({
		key: BILLING_DIALOG_KEY.ADD_CARD,
	});
}

export function useUpgradeReviewDialog() {
	return useDialogOpen<{
		currentPlan: BillingPlan;
		selectedPlan: BillingPlan;
	}>({
		key: BILLING_DIALOG_KEY.UPGRADE_REVIEW,
	});
}
export function useDowngradeReviewDialog() {
	return useDialogOpen<{
		currentPlan: BillingPlan;
		selectedPlan: BillingPlan;
	}>({
		key: BILLING_DIALOG_KEY.DOWNGRADE_REVIEW,
	});
}

export function useSwitchToAnnualDialog() {
	return useDialogOpen<{
		currentPlan: BillingPlan;
		targetPlan: BillingPlan;
	}>({
		key: BILLING_DIALOG_KEY.SWITCH_TO_ANNUAL,
	});
}

export function useScheduleSwitchToMonthlyDialog() {
	return useDialogOpen<{
		currentPlan: BillingPlan;
		targetPlan: BillingPlan;
	}>({
		key: BILLING_DIALOG_KEY.SCHEDULE_SWITCH_TO_MONTHLY,
	});
}

export function useCancelCheckoutAttemptDialog() {
	return useDialogOpen<{
		attemptUuid: string;
		planName: string;
	}>({
		key: BILLING_DIALOG_KEY.CANCEL_CHECKOUT_ATTEMPT,
	});
}
