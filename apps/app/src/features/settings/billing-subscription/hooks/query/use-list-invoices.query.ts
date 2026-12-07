import { useQuery } from "@package/query";
import { CONFIG } from "@/config";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type {
	BillingHistoryFilterParams,
	BillingHistoryQuery,
} from "../../types/billing-history.types";

export function useListInvoices(params?: BillingHistoryFilterParams) {
	return useQuery<
		BillingHistoryQuery.AxiosResponseType,
		BillingHistoryQuery.ErrorResponseType
	>(
		CONFIG.QUERY_KEY.BILLING.INVOICES.LIST(
			(params ?? {}) as Record<string, unknown>,
		),
		() => billingSubscriptionApiService.listInvoices(params),
		{},
	);
}
