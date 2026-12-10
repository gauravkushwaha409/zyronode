import { useQuery } from "@package/query";
import { CONFIG } from "@/config";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { SwitchToAnnualPreviewQuery } from "../../types/subscription.types";

export function useSwitchToAnnualPreview(planId: string | null) {
	return useQuery<
		SwitchToAnnualPreviewQuery.AxiosResponseType,
		SwitchToAnnualPreviewQuery.ErrorResponseType
	>(
		CONFIG.QUERY_KEY.BILLING.SWITCH_TO_ANNUAL_PREVIEW(planId ?? ""),
		() =>
			billingSubscriptionApiService.previewSwitchToAnnual({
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
