import { useInvalidates, useMutation } from "@package/query";
import { toast } from "@package/ui";
import { CONFIG } from "@/config";
import {
	billingMutationErrorCopy,
	errorCodeOf,
} from "../../helpers/billing-access-errors";
import {
	PAYMENT_METHOD_ERROR_CODE,
	PAYMENT_METHOD_LAST_CARD_COPY,
} from "../../helpers/payment-method-errors";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { RemovePaymentMethodMutation } from "../../types/payment-method.types";

export function useRemovePaymentMethodMutation() {
	const { invalidate } = useInvalidates();
	return useMutation<
		RemovePaymentMethodMutation.AxiosResponseType,
		RemovePaymentMethodMutation.ErrorResponseType,
		RemovePaymentMethodMutation.Payload
	>((payload) => billingSubscriptionApiService.removePaymentMethod(payload), {
		invalidateKeys: [
			CONFIG.QUERY_KEY.BILLING.PAYMENT_METHOD.MAIN,
			CONFIG.QUERY_KEY.BILLING.PAYMENT_METHOD.LIST,
		],
		onSuccess: () => {
			toast.success("Payment method removed");
		},
		onError: (error) => {
			// The only card was already gone from under this screen (another member
			// removed the other one): say so, and show the real list.
			if (errorCodeOf(error) === PAYMENT_METHOD_ERROR_CODE.LAST_CARD) {
				toast.error(PAYMENT_METHOD_LAST_CARD_COPY);
				invalidate(CONFIG.QUERY_KEY.BILLING.PAYMENT_METHOD.LIST);
				return;
			}
			const copy = billingMutationErrorCopy(
				error,
				"Failed to remove payment method",
			);
			if (copy) toast.error(copy);
		},
	});
}
