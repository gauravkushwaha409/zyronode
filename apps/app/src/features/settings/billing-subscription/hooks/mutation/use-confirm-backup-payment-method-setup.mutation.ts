import { useMutation } from "@package/query";
import { toast } from "@package/ui";
import { CONFIG } from "@/config";
import { billingMutationErrorCopy } from "../../helpers/billing-access-errors";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { ConfirmBackupPaymentMethodSetupMutation } from "../../types/payment-method.types";

export function useConfirmBackupPaymentMethodSetupMutation() {
	return useMutation<
		ConfirmBackupPaymentMethodSetupMutation.AxiosResponseType,
		ConfirmBackupPaymentMethodSetupMutation.ErrorResponseType,
		ConfirmBackupPaymentMethodSetupMutation.Payload
	>(
		(payload) =>
			billingSubscriptionApiService.confirmBackupPaymentMethodSetup(payload),
		{
			invalidateKeys: [
				CONFIG.QUERY_KEY.BILLING.PAYMENT_METHOD.MAIN,
				CONFIG.QUERY_KEY.BILLING.PAYMENT_METHOD.LIST,
			],
			onSuccess: () => {
				toast.success("Backup payment method saved");
			},
			onError: (error) => {
				const copy = billingMutationErrorCopy(
					error,
					"Failed to save backup payment method",
				);
				if (copy) toast.error(copy);
			},
		},
	);
}
