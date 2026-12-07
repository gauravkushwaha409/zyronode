import { useMutation } from "@package/query";
import { toast } from "@package/ui";
import { CONFIG } from "@/config";
import { billingMutationErrorCopy } from "../../helpers/billing-access-errors";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { ReorderBackupPaymentMethodsMutation } from "../../types/payment-method.types";

export function useReorderBackupPaymentMethodsMutation() {
	return useMutation<
		ReorderBackupPaymentMethodsMutation.AxiosResponseType,
		ReorderBackupPaymentMethodsMutation.ErrorResponseType,
		ReorderBackupPaymentMethodsMutation.Payload
	>(
		(payload) =>
			billingSubscriptionApiService.reorderBackupPaymentMethods(payload),
		{
			invalidateKeys: [CONFIG.QUERY_KEY.BILLING.PAYMENT_METHOD.LIST],
			onSuccess: () => {
				toast.success("Backup priority updated");
			},
			onError: (error) => {
				const copy = billingMutationErrorCopy(
					error,
					"Failed to update backup priority",
				);
				if (copy) toast.error(copy);
			},
		},
	);
}
