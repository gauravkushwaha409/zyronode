import { useQuery } from "@package/query";
import { CONFIG } from "@/config";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { MainPaymentMethodQuery } from "../../types/payment-method.types";

export function useMainPaymentMethod() {
	return useQuery<
		MainPaymentMethodQuery.AxiosResponseType,
		MainPaymentMethodQuery.ErrorResponseType
	>(
		CONFIG.QUERY_KEY.BILLING.PAYMENT_METHOD.MAIN,
		() => billingSubscriptionApiService.getMainPaymentMethod(),
		{},
	);
}
