import { useQueryParams } from "@package/hooks";
import { useDialogOpen } from "@/stores/use-dialog-open.store";
import type { Invoice } from "../../types/billing-history.types";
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
	const { set, remove, value } = useQueryParams();

	const isOpen = value["upgrade-review"] === "active";
	const selectedPlanId = value["upgrade-plan"] ?? undefined;

	const open = (selectedPlanId: string) => {
		set({ "upgrade-review": "active", "upgrade-plan": selectedPlanId });
	};

	const close = () => {
		remove(["upgrade-review", "upgrade-plan"]);
	};

	return {
		isOpen,
		selectedPlanId,
		open,
		close,
	};
}

export function useDowngradeReviewDialog() {
	const { set, remove, value } = useQueryParams();

	const isOpen = value["downgrade-review"] === "active";
	const selectedPlanId = value["downgrade-plan"] ?? undefined;

	const open = (selectedPlanId: string) => {
		set({ "downgrade-review": "active", "downgrade-plan": selectedPlanId });
	};

	const close = () => {
		remove(["downgrade-review", "downgrade-plan"]);
	};

	return {
		isOpen,
		selectedPlanId,
		open,
		close,
	};
}

export function useSwitchToAnnualDialog() {
	const { set, remove, value } = useQueryParams();

	const isOpen = value["switch-to-annual"] === "active";
	const planSlug = value["plan"] ?? undefined;

	const open = (targetPlanSlug: string) => {
		set({ "switch-to-annual": "active", plan: targetPlanSlug });
	};

	const close = () => {
		remove(["switch-to-annual", "plan"]);
	};

	return {
		isOpen,
		planSlug,
		open,
		close,
	};
}

export function useScheduleSwitchToMonthlyDialog() {
	const { set, remove, value } = useQueryParams();

	const isOpen = value["switch-to-monthly"] === "active";
	const targetPlanSlug = value["monthly-plan"] ?? undefined;

	const open = (targetPlanSlug: string) => {
		set({ "switch-to-monthly": "active", "monthly-plan": targetPlanSlug });
	};

	const close = () => {
		remove(["switch-to-monthly", "monthly-plan"]);
	};

	return {
		isOpen,
		targetPlanSlug,
		open,
		close,
	};
}

export function useCancelCheckoutAttemptDialog() {
	return useDialogOpen<{
		attemptUuid: string;
		planName: string;
	}>({
		key: BILLING_DIALOG_KEY.CANCEL_CHECKOUT_ATTEMPT,
	});
}
