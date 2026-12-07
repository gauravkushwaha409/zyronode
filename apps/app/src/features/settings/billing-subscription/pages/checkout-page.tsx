import { getRouteApi } from "@tanstack/react-router";
import { BillingAccessGate } from "@/features/settings/billing-subscription/components/billing-access-gate";
import { CheckoutPageContent } from "@/features/settings/billing-subscription/components/checkout";

const route = getRouteApi(
	"/_protected/$organization/settings/organization-settings/billing-and-subscription/checkout",
);

export default function CheckoutPage() {
	const search = route.useSearch();

	return (
		<BillingAccessGate>
			<CheckoutPageContent search={search} />
		</BillingAccessGate>
	);
}
