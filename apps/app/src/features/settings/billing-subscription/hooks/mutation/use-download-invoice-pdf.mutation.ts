import { useMutation } from "@package/query";
import { toast } from "@package/ui";
import { triggerBlobDownload } from "../../helpers/download-blob";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type {
	DownloadInvoicePdfMutation,
	Invoice,
} from "../../types/billing-history.types";

/** "Invoice-CBQ-2026-000042.pdf", or the uuid before Stripe numbers it. */
export function invoicePdfFileName(
	invoice: Pick<Invoice, "uuid" | "invoice_number">,
) {
	const stem = (invoice.invoice_number ?? invoice.uuid).replace(
		/[^A-Za-z0-9._-]/g,
		"-",
	);
	return `Invoice-${stem}.pdf`;
}

/**
 * Download Invoice (CI-673): fetches the PDF through the backend and saves
 * it, instead of opening the provider's link in another tab.
 */
export function useDownloadInvoicePdfMutation() {
	return useMutation<
		DownloadInvoicePdfMutation.AxiosResponseType,
		DownloadInvoicePdfMutation.ErrorResponseType,
		Pick<Invoice, "uuid" | "invoice_number">
	>(
		(invoice) => billingSubscriptionApiService.downloadInvoicePdf(invoice.uuid),
		{
			retry: false,
			onSuccess: (response, invoice) => {
				triggerBlobDownload(response.data, invoicePdfFileName(invoice));
			},
			onError: () => {
				toast.error("Couldn't download this invoice. Try again.");
			},
		},
	);
}
