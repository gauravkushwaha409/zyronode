import { useMutation } from "@package/query";
import { ADMIN_QUERY_KEY } from "@/config/admin-api";
import {
	billingSettingsService,
	type UpdateBillingSettingsPayload,
} from "../services/billing-settings.service";

export function useUpdateBillingSettingsMutation() {
	return useMutation(
		(payload: UpdateBillingSettingsPayload) =>
			billingSettingsService.updateSettings(payload),
		{
			invalidateKeys: [ADMIN_QUERY_KEY.PLANS.LIST],
		},
	);
}
