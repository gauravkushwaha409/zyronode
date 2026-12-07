import { useQuery } from "@package/query";
import { CONFIG } from "@/config";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { UpgradePreviewQuery } from "../../types/subscription.types";

export function useUpgradePreview(planId: number | null) {
	return useQuery<
		UpgradePreviewQuery.AxiosResponseType,
		UpgradePreviewQuery.ErrorResponseType
	>(
		CONFIG.QUERY_KEY.BILLING.UPGRADE_PREVIEW(planId ?? 0),
		() =>
			billingSubscriptionApiService.previewUpgrade({
				plan_id: planId as number,
			}),
		{},
		// Never serve a cached preview.
		{
			enabled: planId !== null,
			staleTime: 0,
			gcTime: 0,
			refetchOnMount: "always",
		},
	);
}
