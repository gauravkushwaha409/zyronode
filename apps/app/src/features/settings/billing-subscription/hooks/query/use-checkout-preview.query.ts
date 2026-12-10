import { useQuery } from "@package/query";
import { CONFIG } from "@/config";
import { addressKey } from "../../helpers/billing-address";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { BillingAddress } from "../../types/billing-details.types";
import type { CheckoutPreviewQuery } from "../../types/checkout.types";

export function useCheckoutPreview(
	planId: string | null,
	billingAddress: BillingAddress | null = null,
) {
	return useQuery<
		CheckoutPreviewQuery.AxiosResponseType,
		CheckoutPreviewQuery.ErrorResponseType
	>(
		CONFIG.QUERY_KEY.BILLING.CHECKOUT_PREVIEW(
			planId ?? "",
			addressKey(billingAddress),
		),
		() =>
			billingSubscriptionApiService.previewCheckout({
				plan_id: planId as string,
				...(billingAddress ? { billing_address: billingAddress } : {}),
			}),
		{},
		// Totals come straight from Stripe and must never be a stale quote.
		{
			enabled: planId !== null,
			retry: 1,
			staleTime: 0,
			gcTime: 0,
			// Keep the last quote visible while another plan's loads.
			placeholderData: (previous) => previous,
		},
	);
}
