import { useMutation } from "@package/query";
import { toast } from "@package/ui";
import { CONFIG } from "@/config";
import { billingMutationErrorCopy } from "../../helpers/billing-access-errors";
import { downgradeOverLimitFromError } from "../../helpers/over-limit";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { ScheduleDowngradeMutation } from "../../types/subscription.types";

export function useScheduleDowngradeMutation() {
	return useMutation<
		ScheduleDowngradeMutation.AxiosResponseType,
		ScheduleDowngradeMutation.ErrorResponseType,
		ScheduleDowngradeMutation.Payload
	>((payload) => billingSubscriptionApiService.scheduleDowngrade(payload), {
		invalidateKeys: [
			CONFIG.QUERY_KEY.BILLING.CURRENT_SUBSCRIPTION,
			CONFIG.QUERY_KEY.BILLING.USAGE,
			CONFIG.QUERY_KEY.BILLING.UPCOMING_INVOICE,
			CONFIG.QUERY_KEY.BILLING.WORKSPACE_PLANS,
		],
		onSuccess: () => {
			toast.success("Downgrade scheduled");
		},
		onError: (error) => {
			// The review dialog lists what is over (P4 pre-check): no toast.
			if (downgradeOverLimitFromError(error)) return;
			const copy = billingMutationErrorCopy(error, "Failed to schedule downgrade");
			if (copy) toast.error(copy);
		},
	});
}
