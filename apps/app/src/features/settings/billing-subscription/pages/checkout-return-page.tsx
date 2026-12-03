import { getRouteApi } from "@tanstack/react-router";
import { BillingAccessGate } from "@/features/settings/billing-subscription/components/billing-access-gate";
import { CheckoutReturnContent } from "@/features/settings/billing-subscription/components/checkout";

const route = getRouteApi(
	"/_protected/$organization/settings/organization-settings/billing-and-subscription/checkout-return",
);

/**
 * Where Stripe (or a hosted Checkout started before in-app checkout) sends
 * the member back. Reads the result from the URL, then waits for the plan.
 */
export default function CheckoutReturnPage() {
	const search = route.useSearch();

	return (
		<BillingAccessGate>
			<CheckoutReturnContent search={search} />
		</BillingAccessGate>
	);
}
