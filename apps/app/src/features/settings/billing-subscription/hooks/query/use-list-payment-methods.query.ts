import { useQuery } from "@package/query";
import { CONFIG } from "@/config";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { ListPaymentMethodsQuery } from "../../types/payment-method.types";

export function useListPaymentMethods(queryOptions?: { enabled?: boolean }) {
	return useQuery<
		ListPaymentMethodsQuery.AxiosResponseType,
		ListPaymentMethodsQuery.ErrorResponseType
	>(
		CONFIG.QUERY_KEY.BILLING.PAYMENT_METHOD.LIST,
		() => billingSubscriptionApiService.listPaymentMethods(),
		{},
		queryOptions,
	);
}
