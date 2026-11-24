import { createFileRoute } from "@tanstack/react-router";
import { BillingAndSubscription } from "@/features/billing";

export const Route = createFileRoute(
	"/_protected/$organization/settings/organization-settings/billing-and-subscription",
)({
	component: RouteComponent,
});

function RouteComponent() {
	const { organization } = Route.useParams();
	return <BillingAndSubscription organizationId={organization} />;
}
