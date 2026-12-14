import { useMutation } from "@package/query";
import { toast } from "@package/ui";
import { CONFIG } from "@/config";
import { billingMutationErrorCopy } from "../../helpers/billing-access-errors";
import {
	CHECKOUT_ERROR_CODE,
	getErrorCode,
} from "../../helpers/checkout-errors";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { UpgradeSubscriptionMutation } from "../../types/subscription.types";

/**
 * The caller decides what a successful response means: `applied` is done,
 * `requires_action` still needs the bank's check (see usePlanChangeFlow),
 * so no success toast is raised here.
 */
export function useUpgradeSubscriptionMutation() {
	return useMutation<
		UpgradeSubscriptionMutation.AxiosResponseType,
		UpgradeSubscriptionMutation.ErrorResponseType,
		UpgradeSubscriptionMutation.Payload
	>(
		(payload) =>
			billingSubscriptionApiService.upgradeSubscription({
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
				const copy = billingMutationErrorCopy(
					error,
					"Failed to upgrade subscription",
				);
				if (copy) toast.error(copy);
			},
		},
	);
}
