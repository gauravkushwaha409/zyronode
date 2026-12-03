import { useMutation } from "@package/query";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { RecordBillingViewedMutation } from "../../types/billing-access.types";

/**
 * Records a `billing.viewed` audit entry for one page open. Safe to replay:
 * the server ignores a repeated `view_id` from the same member for an hour.
 */
export function useRecordBillingViewedMutation() {
	return useMutation<
		RecordBillingViewedMutation.AxiosResponseType,
		RecordBillingViewedMutation.ErrorResponseType,
		RecordBillingViewedMutation.Payload
	>((payload) => billingSubscriptionApiService.recordBillingViewed(payload));
}
