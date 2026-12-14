import { useInvalidates, useMutation } from "@package/query";
import { toast } from "@package/ui";
import { CONFIG } from "@/config";
import {
	billingMutationErrorCopy,
	errorCodeOf,
} from "../../helpers/billing-access-errors";
import { daysRemainingUntil } from "../../helpers/billing-dates";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { StartTrialMutation } from "../../types/subscription.types";

/** Stable `error_code` values of a refused trial start. */
const NOT_TRIAL_PLAN_CODE = "not_trial_plan";
const TRIAL_ALREADY_USED_CODE = "trial_already_used";
const NOT_ON_FREE_PLAN_CODE = "not_on_free_plan";
const NOT_TRIAL_PLAN_COPY =
	"A free trial isn't available on this plan. Refresh to see the plans you can trial.";
const TRIAL_UNAVAILABLE_COPY =
	"A free trial isn't available for this workspace.";

const BILLING_KEYS_TO_REFRESH = [
	CONFIG.QUERY_KEY.BILLING.CURRENT_SUBSCRIPTION,
	CONFIG.QUERY_KEY.BILLING.WORKSPACE_PLANS,
];

export function useStartTrialMutation() {
	const { invalidateMany } = useInvalidates();
	return useMutation<
		StartTrialMutation.AxiosResponseType,
		StartTrialMutation.ErrorResponseType,
		StartTrialMutation.Payload
	>((payload) => billingSubscriptionApiService.startTrial(payload), {
		invalidateKeys: [
			...BILLING_KEYS_TO_REFRESH,
			CONFIG.QUERY_KEY.BILLING.USAGE,
			CONFIG.QUERY_KEY.BILLING.UPCOMING_INVOICE,
		],
		onSuccess: (response) => {
			const trialEndsAt = response.data?.data?.trial_ends_at;
			const days = trialEndsAt ? daysRemainingUntil(new Date(trialEndsAt)) : null;
			toast.success(
				days
					? `Your ${days}-day free trial has started. No card needed.`
					: "Your free trial has started. No card needed.",
			);
		},
		onError: (error) => {
			const code = errorCodeOf(error);
			if (code === NOT_TRIAL_PLAN_CODE) {
				toast.error(NOT_TRIAL_PLAN_COPY);
				return;
			}
			if (code === TRIAL_ALREADY_USED_CODE || code === NOT_ON_FREE_PLAN_CODE) {
				// The screen was out of date: show what is true now.
				toast.error(TRIAL_UNAVAILABLE_COPY);
				void invalidateMany(BILLING_KEYS_TO_REFRESH);
				return;
			}
			const copy = billingMutationErrorCopy(error, "Failed to start trial");
			if (copy) toast.error(copy);
		},
	});
}
