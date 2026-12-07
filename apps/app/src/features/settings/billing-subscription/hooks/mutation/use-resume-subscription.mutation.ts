import { useMutation } from "@package/query";
import { toast } from "@package/ui";
import { CONFIG } from "@/config";
import { billingMutationErrorCopy } from "../../helpers/billing-access-errors";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { ResumeSubscriptionMutation } from "../../types/subscription.types";

export function useResumeSubscriptionMutation() {
	return useMutation<
		ResumeSubscriptionMutation.AxiosResponseType,
		ResumeSubscriptionMutation.ErrorResponseType
	>(() => billingSubscriptionApiService.resumeSubscription(), {
		invalidateKeys: [
			CONFIG.QUERY_KEY.BILLING.CURRENT_SUBSCRIPTION,
			CONFIG.QUERY_KEY.BILLING.USAGE,
			CONFIG.QUERY_KEY.BILLING.UPCOMING_INVOICE,
		],
		onSuccess: () => {
			toast.success("Your subscription has been resumed");
		},
		onError: (error) => {
			const copy = billingMutationErrorCopy(
				error,
				"Failed to resume subscription",
			);
			if (copy) toast.error(copy);
		},
	});
}
