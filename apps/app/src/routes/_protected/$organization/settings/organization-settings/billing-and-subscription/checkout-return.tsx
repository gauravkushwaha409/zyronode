import { createFileRoute } from "@tanstack/react-router";
import CheckoutReturnPage from "@/features/settings/billing-subscription/pages/checkout-return-page";
import { checkoutReturnSearchSchema } from "@/features/settings/billing-subscription/schemas/checkout.schema";

export const Route = createFileRoute(
	"/_protected/$organization/settings/organization-settings/billing-and-subscription/checkout-return",
)({
	validateSearch: checkoutReturnSearchSchema,
	component: RouteComponent,
});

function RouteComponent() {
	return <CheckoutReturnPage />;
}
