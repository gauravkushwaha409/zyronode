import { useMutation } from "@package/query";
import { toast } from "@package/ui";
import { CONFIG } from "@/config";
import { billingMutationErrorCopy } from "../../helpers/billing-access-errors";
import {
	CHECKOUT_ERROR_CODE,
	getErrorCode,
} from "../../helpers/checkout-errors";
import { downgradeOverLimitFromError } from "../../helpers/over-limit";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { SwitchCycleToAnnualMutation } from "../../types/subscription.types";

/** See useUpgradeSubscriptionMutation: the caller handles the outcome. */
export function useSwitchCycleToAnnualMutation() {
	return useMutation<
		SwitchCycleToAnnualMutation.AxiosResponseType,
		SwitchCycleToAnnualMutation.ErrorResponseType,
		SwitchCycleToAnnualMutation.Payload
	>(
		(payload) =>
			billingSubscriptionApiService.switchCycleToAnnual({
				...payload,
				supports_authentication: true,
			}),
		{
			invalidateKeys: [
				CONFIG.QUERY_KEY.BILLING.CURRENT_SUBSCRIPTION,
				CONFIG.QUERY_KEY.BILLING.USAGE,
				CONFIG.QUERY_KEY.BILLING.UPCOMING_INVOICE,
				CONFIG.QUERY_KEY.BILLING.WORKSPACE_PLANS,
			],
			onError: (error) => {
				// A declined card is shown inline in the dialog.
				if (
					getErrorCode(error) === CHECKOUT_ERROR_CODE.PLAN_CHANGE_PAYMENT_DECLINED
				)
					return;
				// The dialog lists what is over the annual plan (P4): no toast.
				if (downgradeOverLimitFromError(error)) return;
				const copy = billingMutationErrorCopy(
					error,
					"Failed to switch to annual billing",
				);
				if (copy) toast.error(copy);
			},
		},
	);
}
