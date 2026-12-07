import { useQuery } from "@package/query";
import { CONFIG } from "@/config";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { BillingAccessContactsQuery } from "../../types/billing-access.types";

/**
 * The Owner and active Billing members, for the billing lock page. Open to
 * every active member; it carries no plan, price, usage or invoice data.
 * Read fresh on every open so a deactivated member drops out at once.
 */
export function useBillingAccessContacts() {
	return useQuery<
		BillingAccessContactsQuery.AxiosResponseType,
		BillingAccessContactsQuery.ErrorResponseType
	>(
		CONFIG.QUERY_KEY.BILLING.ACCESS_CONTACTS,
		() => billingSubscriptionApiService.getAccessContacts(),
		{},
		{ staleTime: 0, refetchOnMount: "always" },
	);
}
