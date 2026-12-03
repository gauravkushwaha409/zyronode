import { useMutation } from "@package/query";
import { toast } from "@package/ui";
import { CONFIG } from "@/config";
import { billingMutationErrorCopy } from "../../helpers/billing-access-errors";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { CancelScheduledDowngradeMutation } from "../../types/subscription.types";

export function useCancelScheduledDowngradeMutation() {
	return useMutation<
		CancelScheduledDowngradeMutation.AxiosResponseType,
		CancelScheduledDowngradeMutation.ErrorResponseType
	>(() => billingSubscriptionApiService.cancelScheduledDowngrade(), {
		invalidateKeys: [
			CONFIG.QUERY_KEY.BILLING.CURRENT_SUBSCRIPTION,
			CONFIG.QUERY_KEY.BILLING.USAGE,
			CONFIG.QUERY_KEY.BILLING.UPCOMING_INVOICE,
		],
		onSuccess: () => {
			toast.success("Scheduled downgrade cancelled");
		},
		onError: (error) => {
			const copy = billingMutationErrorCopy(
				error,
				"Failed to cancel the scheduled downgrade",
			);
			if (copy) toast.error(copy);
		},
	});
}
