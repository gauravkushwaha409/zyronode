import { useMutation } from "@package/query";
import { toast } from "@package/ui";
import { billingMutationErrorCopy } from "../../helpers/billing-access-errors";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { StartPaymentMethodSetupMutation } from "../../types/payment-method.types";

export function useStartPaymentMethodSetupMutation() {
	return useMutation<
		StartPaymentMethodSetupMutation.AxiosResponseType,
		StartPaymentMethodSetupMutation.ErrorResponseType,
		StartPaymentMethodSetupMutation.Payload
	>(
		(payload) => billingSubscriptionApiService.startPaymentMethodSetup(payload),
		{
			onSuccess: (response) => {
				const setupUrl = response.data.data?.setup_url;
				if (!setupUrl) {
					toast.error("Failed to start card setup");
					return;
				}
				window.location.href = setupUrl;
			},
			onError: (error) => {
				const copy = billingMutationErrorCopy(error, "Failed to start card setup");
				if (copy) toast.error(copy);
			},
		},
	);
}
