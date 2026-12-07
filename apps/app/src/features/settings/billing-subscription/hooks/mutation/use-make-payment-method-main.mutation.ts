import { useMutation } from "@package/query";
import { toast } from "@package/ui";
import { CONFIG } from "@/config";
import { billingMutationErrorCopy } from "../../helpers/billing-access-errors";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { MakePaymentMethodMainMutation } from "../../types/payment-method.types";

/**
 * Makes a backup card the main card. The old main becomes the first backup, so
 * the whole list (and everything that reads the main card) is refreshed.
 */
export function useMakePaymentMethodMainMutation() {
	return useMutation<
		MakePaymentMethodMainMutation.AxiosResponseType,
		MakePaymentMethodMainMutation.ErrorResponseType,
		MakePaymentMethodMainMutation.Payload
	>((payload) => billingSubscriptionApiService.makePaymentMethodMain(payload), {
		invalidateKeys: [
			CONFIG.QUERY_KEY.BILLING.PAYMENT_METHOD.MAIN,
			CONFIG.QUERY_KEY.BILLING.PAYMENT_METHOD.LIST,
		],
		onSuccess: () => {
			toast.success("Main card changed");
		},
		onError: (error) => {
			const copy = billingMutationErrorCopy(
				error,
				"We couldn't change your main card. Try again in a minute.",
			);
			if (copy) toast.error(copy);
		},
	});
}
