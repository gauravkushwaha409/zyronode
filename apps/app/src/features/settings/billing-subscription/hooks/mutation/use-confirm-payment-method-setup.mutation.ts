import { useMutation } from "@package/query";
import { toast } from "@package/ui";
import { CONFIG } from "@/config";
import { billingMutationErrorCopy } from "../../helpers/billing-access-errors";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { ConfirmPaymentMethodSetupMutation } from "../../types/payment-method.types";

export function useConfirmPaymentMethodSetupMutation() {
	return useMutation<
		ConfirmPaymentMethodSetupMutation.AxiosResponseType,
		ConfirmPaymentMethodSetupMutation.ErrorResponseType,
		ConfirmPaymentMethodSetupMutation.Payload
	>(
		(payload) => billingSubscriptionApiService.confirmPaymentMethodSetup(payload),
		{
			invalidateKeys: [
				CONFIG.QUERY_KEY.BILLING.PAYMENT_METHOD.MAIN,
				CONFIG.QUERY_KEY.BILLING.PAYMENT_METHOD.LIST,
			],
			onSuccess: () => {
				toast.success("Payment method saved");
			},
			onError: (error) => {
				const copy = billingMutationErrorCopy(
					error,
					"Failed to save payment method",
				);
				if (copy) toast.error(copy);
			},
		},
	);
}
