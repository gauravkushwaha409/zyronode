import { useMutation } from "@package/query";
import { toast } from "@package/ui";
import { billingMutationErrorCopy } from "../../helpers/billing-access-errors";
import { checkoutReturnUrl } from "../../helpers/checkout-urls";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { CreateCheckoutSessionMutation } from "../../types/checkout.types";

export function useCreateCheckoutSessionMutation() {
	return useMutation<
		CreateCheckoutSessionMutation.AxiosResponseType,
		CreateCheckoutSessionMutation.ErrorResponseType,
		Omit<CreateCheckoutSessionMutation.Payload, "success_url" | "cancel_url">
	>(
		(payload) =>
			billingSubscriptionApiService.createCheckoutSession({
				...payload,
				success_url: checkoutReturnUrl({ checkout: "success" }),
				cancel_url: checkoutReturnUrl({ checkout: "cancelled" }),
			}),
		{
			onSuccess: (response) => {
				const checkoutUrl = response.data.data?.checkout_url;
				if (!checkoutUrl) {
					toast.error("Failed to start checkout");
					return;
				}
				window.location.href = checkoutUrl;
			},
			onError: (error) => {
				const copy = billingMutationErrorCopy(error, "Failed to start checkout");
				if (copy) toast.error(copy);
			},
		},
	);
}
