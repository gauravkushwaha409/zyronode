import { useQuery } from "@package/query";
import { CONFIG } from "@/config";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { SwitchToMonthlyPreviewQuery } from "../../types/subscription.types";

export function useSwitchToMonthlyPreview(planId: string | null) {
	return useQuery<
		SwitchToMonthlyPreviewQuery.AxiosResponseType,
		SwitchToMonthlyPreviewQuery.ErrorResponseType
	>(
		CONFIG.QUERY_KEY.BILLING.SWITCH_TO_MONTHLY_PREVIEW(planId ?? ""),
		() =>
			billingSubscriptionApiService.previewScheduleSwitchToMonthly({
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
