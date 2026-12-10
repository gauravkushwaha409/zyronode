import { createFileRoute } from "@tanstack/react-router";
import CheckoutPage from "@/features/settings/billing-subscription/pages/checkout-page";
import { checkoutSearchSchema } from "@/features/settings/billing-subscription/schemas/checkout.schema";

export const Route = createFileRoute(
	"/_protected/$organization/settings/organization-settings/billing-and-subscription/checkout",
)({
	validateSearch: checkoutSearchSchema,
	component: RouteComponent,
});

function RouteComponent() {
	return <CheckoutPage />;
}
