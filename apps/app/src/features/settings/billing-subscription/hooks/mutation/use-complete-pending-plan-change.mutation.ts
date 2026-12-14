import { useMutation } from "@package/query";
import { CONFIG } from "@/config";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { CompletePendingPlanChangeMutation } from "../../types/subscription.types";

/** Idempotent: re-reads Stripe and applies the change if it was paid. */
export function useCompletePendingPlanChangeMutation() {
	return useMutation<
		CompletePendingPlanChangeMutation.AxiosResponseType,
		CompletePendingPlanChangeMutation.ErrorResponseType,
		void
	>(() => billingSubscriptionApiService.completePendingPlanChange(), {
		invalidateKeys: [
			CONFIG.QUERY_KEY.BILLING.CURRENT_SUBSCRIPTION,
			CONFIG.QUERY_KEY.BILLING.USAGE,
			CONFIG.QUERY_KEY.BILLING.UPCOMING_INVOICE,
			CONFIG.QUERY_KEY.BILLING.INVOICES.INVALIDATE,
			CONFIG.QUERY_KEY.BILLING.WORKSPACE_PLANS,
		],
	});
}
