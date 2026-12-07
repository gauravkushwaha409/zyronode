import { createFileRoute } from "@tanstack/react-router";
import ChoosePlanPage from "@/features/settings/billing-subscription/pages/choose-plan-page";

export const Route = createFileRoute(
	"/_protected/$organization/settings/organization-settings/billing-and-subscription/choose-plan",
)({
	component: RouteComponent,
});

function RouteComponent() {
	return <ChoosePlanPage />;
}
