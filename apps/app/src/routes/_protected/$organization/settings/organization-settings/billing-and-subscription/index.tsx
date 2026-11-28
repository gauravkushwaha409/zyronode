import { createFileRoute } from "@tanstack/react-router";
import BillingSubscriptionPage from "@/features/settings/billing-subscription/pages/billing-subscription-page";

export const Route = createFileRoute(
	"/_protected/$organization/settings/organization-settings/billing-and-subscription/",
)({
	component: RouteComponent,
});

function RouteComponent() {
	return <BillingSubscriptionPage />;
}
