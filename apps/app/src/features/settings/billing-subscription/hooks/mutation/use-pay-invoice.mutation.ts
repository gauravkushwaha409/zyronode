import { useMutation } from "@package/query";
import { CONFIG } from "@/config";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { PayInvoiceMutation } from "../../types/billing-history.types";

/**
 * Retry payment of an open invoice (CHATBOQ-2107). The server makes the
 * charge idempotent per invoice, so a double click or a replay is safe.
 * Errors are handled by the caller: a decline stays in the dialog.
 */
export function usePayInvoiceMutation() {
	return useMutation<
		PayInvoiceMutation.AxiosResponseType,
		PayInvoiceMutation.ErrorResponseType,
		string
	>((invoiceUuid) => billingSubscriptionApiService.payInvoice(invoiceUuid), {
		retry: false,
		invalidateKeys: [
			CONFIG.QUERY_KEY.BILLING.INVOICES.INVALIDATE,
			CONFIG.QUERY_KEY.BILLING.CURRENT_SUBSCRIPTION,
			CONFIG.QUERY_KEY.BILLING.UPCOMING_INVOICE,
			CONFIG.QUERY_KEY.BILLING.USAGE,
		],
	});
}
