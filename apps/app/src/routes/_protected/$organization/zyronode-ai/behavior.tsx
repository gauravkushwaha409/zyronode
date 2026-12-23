import { createFileRoute } from "@tanstack/react-router";
import { BehaviorPage } from "@/features/zyronode-ai/components/behavior-page";

export const Route = createFileRoute(
	"/_protected/$organization/zyronode-ai/behavior",
)({
	component: RouteComponent,
});

function RouteComponent() {
	return <BehaviorPage />;
}
