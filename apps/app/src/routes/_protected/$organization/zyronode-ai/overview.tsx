import { PageHeader } from "@package/ui";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute(
	"/_protected/$organization/zyronode-ai/overview",
)({
	component: RouteComponent,
});

function RouteComponent() {
	return (
		<div className="p-6 space-y-6">
			<PageHeader
				title="Overview"
				description="Zyronode AI overview and configuration"
			/>
			<div className="rounded-xl border border-dashed border-gray-200 bg-white p-12 text-center">
				<p className="typo-t3 text-gray-500">Zyronode AI Overview — coming soon</p>
			</div>
		</div>
	);
}