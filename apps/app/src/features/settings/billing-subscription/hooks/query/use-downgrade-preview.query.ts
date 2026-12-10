import { useQuery } from "@package/query";
import { CONFIG } from "@/config";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { DowngradePreviewQuery } from "../../types/subscription.types";

export function useDowngradePreview(planId: string | null) {
	return useQuery<
		DowngradePreviewQuery.AxiosResponseType,
		DowngradePreviewQuery.ErrorResponseType
	>(
		CONFIG.QUERY_KEY.BILLING.DOWNGRADE_PREVIEW(planId ?? ""),
		() =>
			billingSubscriptionApiService.previewDowngrade({
				plan_id: planId as string,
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
