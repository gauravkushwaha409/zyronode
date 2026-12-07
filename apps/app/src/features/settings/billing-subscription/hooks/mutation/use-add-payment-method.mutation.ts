import { useMutation } from "@package/query";
import { toast } from "@package/ui";
import { CONFIG } from "@/config";
import { PAYMENT_METHOD_ALREADY_SAVED_COPY } from "../../helpers/payment-method-errors";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { AddPaymentMethodMutation } from "../../types/payment-method.types";

/**
 * Saves the card of a finished in-app card setup. The first card becomes the
 * main card, every later one a backup; a card already on file is not added
 * again. The refusal copy is shown by the dialog, so only success toasts here.
 */
export function useAddPaymentMethodMutation() {
	return useMutation<
		AddPaymentMethodMutation.AxiosResponseType,
		AddPaymentMethodMutation.ErrorResponseType,
		AddPaymentMethodMutation.Payload
	>((payload) => billingSubscriptionApiService.addPaymentMethod(payload), {
		invalidateKeys: [
			CONFIG.QUERY_KEY.BILLING.PAYMENT_METHOD.MAIN,
			CONFIG.QUERY_KEY.BILLING.PAYMENT_METHOD.LIST,
		],
		onSuccess: (response) => {
			if (response.data.data?.already_saved) {
				toast.info(PAYMENT_METHOD_ALREADY_SAVED_COPY);
				return;
			}
			toast.success("Card saved");
		},
	});
}
