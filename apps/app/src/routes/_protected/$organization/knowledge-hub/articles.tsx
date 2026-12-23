import { PageHeader } from "@package/ui";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute(
	"/_protected/$organization/knowledge-hub/articles",
)({
	component: RouteComponent,
});

function RouteComponent() {
	return (
		<div className="p-6 space-y-6">
			<PageHeader
				title="Articles"
				description="Manage your knowledge base articles"
			/>
			<div className="rounded-xl border border-dashed border-gray-200 bg-white p-12 text-center">
				<p className="typo-t3 text-gray-500">Articles — coming soon</p>
			</div>
		</div>
	);
}
