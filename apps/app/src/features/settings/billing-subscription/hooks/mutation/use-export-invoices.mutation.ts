import { useMutation } from "@package/query";
import { toast } from "@package/ui";
import { triggerBlobDownload } from "../../helpers/download-blob";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { ExportBillingHistoryMutation } from "../../types/billing-history.types";

export function useExportInvoicesMutation() {
	return useMutation<
		ExportBillingHistoryMutation.AxiosResponseType,
		ExportBillingHistoryMutation.ErrorResponseType,
		ExportBillingHistoryMutation.Payload
	>((payload) => billingSubscriptionApiService.exportInvoices(payload), {
		onSuccess: (response, variables) => {
			triggerBlobDownload(
				response.data,
				`billing-history-${variables.from_date}-to-${variables.to_date}.csv`,
			);
			toast.success("Billing history exported successfully");
		},
		onError: () => {
			toast.error("Failed to export billing history. Please try again.");
		},
	});
}
