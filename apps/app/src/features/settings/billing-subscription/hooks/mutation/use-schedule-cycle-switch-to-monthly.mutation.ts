import { useMutation } from "@package/query";
import { toast } from "@package/ui";
import { CONFIG } from "@/config";
import { billingMutationErrorCopy } from "../../helpers/billing-access-errors";
import { downgradeOverLimitFromError } from "../../helpers/over-limit";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { ScheduleCycleSwitchToMonthlyMutation } from "../../types/subscription.types";

export function useScheduleCycleSwitchToMonthlyMutation() {
	return useMutation<
		ScheduleCycleSwitchToMonthlyMutation.AxiosResponseType,
		ScheduleCycleSwitchToMonthlyMutation.ErrorResponseType,
		ScheduleCycleSwitchToMonthlyMutation.Payload
	>(
		(payload) =>
			billingSubscriptionApiService.scheduleCycleSwitchToMonthly(payload),
		{
			invalidateKeys: [
				CONFIG.QUERY_KEY.BILLING.CURRENT_SUBSCRIPTION,
				CONFIG.QUERY_KEY.BILLING.USAGE,
				CONFIG.QUERY_KEY.BILLING.UPCOMING_INVOICE,
			],
			onSuccess: () => {
				toast.success("Switch to monthly billing scheduled");
			},
			onError: (error) => {
				// The dialog lists what is over the monthly plan (P4): no toast.
				if (downgradeOverLimitFromError(error)) return;
				const copy = billingMutationErrorCopy(
					error,
					"Failed to schedule switch to monthly billing",
				);
				if (copy) toast.error(copy);
			},
		},
	);
}
