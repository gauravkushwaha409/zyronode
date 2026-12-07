import { useQuery } from "@package/query";
import { CONFIG } from "@/config";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { UpcomingInvoiceQuery } from "../../types/upcoming-invoice.types";

/**
 * The next renewal invoice, or the reason none is scheduled. The server caches
 * it for 60 seconds, so the client treats it as stale after the same time.
 * Not retried automatically: a Stripe failure shows a Retry button instead.
 */
export function useUpcomingInvoice(options?: { enabled?: boolean }) {
	return useQuery<
		UpcomingInvoiceQuery.AxiosResponseType,
		UpcomingInvoiceQuery.ErrorResponseType
	>(
		CONFIG.QUERY_KEY.BILLING.UPCOMING_INVOICE,
		() => billingSubscriptionApiService.getUpcomingInvoice(),
		{},
		{
			...options,
			retry: false,
			staleTime: 1000 * 60,
			refetchOnMount: true,
		},
	);
}
