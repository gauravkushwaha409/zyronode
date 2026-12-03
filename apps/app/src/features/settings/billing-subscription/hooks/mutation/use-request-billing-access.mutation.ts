import { useMutation, useSetQueryData } from "@package/query";
import { CONFIG } from "@/config";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type {
	BillingAccessContactsQuery,
	RequestBillingAccessMutation,
} from "../../types/billing-access.types";

/**
 * Sends a billing access request from the lock page. On success the request
 * hold is written into the cached contacts response, so the lock page shows
 * it without another read. Never auto-retried: the server answers a repeat
 * inside 24 hours with the first request's times, but a retry is the
 * member's choice.
 */
export function useRequestBillingAccessMutation() {
	const { setQueryData } = useSetQueryData();

	return useMutation<
		RequestBillingAccessMutation.AxiosResponseType,
		RequestBillingAccessMutation.ErrorResponseType
	>(() => billingSubscriptionApiService.requestBillingAccess(), {
		retry: false,
		onSuccess: (response) => {
			const result = response.data.data;
			if (!result) return;
			setQueryData<
				BillingAccessContactsQuery.AxiosResponseType,
				BillingAccessContactsQuery.AxiosResponseType | undefined
			>(CONFIG.QUERY_KEY.BILLING.ACCESS_CONTACTS, (old) => {
				const contacts = old?.data.data;
				if (!old || !contacts) return old;
				return {
					...old,
					data: {
						...old.data,
						data: {
							...contacts,
							last_requested_at: result.requested_at,
							next_request_at: result.next_request_at,
						},
					},
				};
			});
		},
	});
}
