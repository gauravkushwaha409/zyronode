import { useMutation } from "@package/query";
import { ADMIN_QUERY_KEY } from "@/config/admin-api";
import { subscriptionService } from "@/features/plans/services/subscription-service";
import type { UpdateBillingSettingsPayload } from "@/features/plans/types/subscription.types";

export function useUpdateBillingSettingsMutation() {
	return useMutation(
		(payload: UpdateBillingSettingsPayload) =>
			subscriptionService.updateBillingSettings(payload),
		{
			invalidateKeys: [ADMIN_QUERY_KEY.PLANS.LIST],
		},
	);
}
