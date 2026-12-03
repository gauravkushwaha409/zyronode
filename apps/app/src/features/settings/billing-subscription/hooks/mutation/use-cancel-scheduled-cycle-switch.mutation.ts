import { useMutation } from "@package/query";
import { toast } from "@package/ui";
import { CONFIG } from "@/config";
import { billingMutationErrorCopy } from "../../helpers/billing-access-errors";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { CancelScheduledCycleSwitchMutation } from "../../types/subscription.types";

export function useCancelScheduledCycleSwitchMutation() {
	return useMutation<
		CancelScheduledCycleSwitchMutation.AxiosResponseType,
		CancelScheduledCycleSwitchMutation.ErrorResponseType
	>(() => billingSubscriptionApiService.cancelScheduledCycleSwitch(), {
		invalidateKeys: [
			CONFIG.QUERY_KEY.BILLING.CURRENT_SUBSCRIPTION,
			CONFIG.QUERY_KEY.BILLING.USAGE,
			CONFIG.QUERY_KEY.BILLING.UPCOMING_INVOICE,
		],
		onSuccess: () => {
			toast.success("Scheduled billing cycle switch cancelled");
		},
		onError: (error) => {
			const copy = billingMutationErrorCopy(
				error,
				"Failed to cancel the scheduled switch",
			);
			if (copy) toast.error(copy);
		},
	});
}
