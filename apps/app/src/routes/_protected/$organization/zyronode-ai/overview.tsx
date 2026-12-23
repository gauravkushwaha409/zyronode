import { createFileRoute } from "@tanstack/react-router";
import { OverviewPage } from "@/features/zyronode-ai/components/overview-page";

export const Route = createFileRoute(
	"/_protected/$organization/zyronode-ai/overview",
)({
	component: RouteComponent,
});

function RouteComponent() {
	return <OverviewPage />;
}