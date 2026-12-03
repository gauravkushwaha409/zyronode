import { useQuery } from "@package/query";
import { CONFIG } from "@/config";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { SwitchToAnnualPreviewQuery } from "../../types/subscription.types";

export function useSwitchToAnnualPreview(planId: number | null) {
	return useQuery<
		SwitchToAnnualPreviewQuery.AxiosResponseType,
		SwitchToAnnualPreviewQuery.ErrorResponseType
	>(
		CONFIG.QUERY_KEY.BILLING.SWITCH_TO_ANNUAL_PREVIEW(planId ?? 0),
		() =>
			billingSubscriptionApiService.previewSwitchToAnnual({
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
