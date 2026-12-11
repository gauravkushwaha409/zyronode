import { PageHeader } from "@package/ui";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute(
	"/_protected/$organization/settings/organization-settings/organization-information",
)({
	component: RouteComponent,
});

function RouteComponent() {
	return (
		<div className="space-y-6">
			<PageHeader
				title="Organization Information"
				description="Organization name, website and profile."
			/>
			<div className="rounded-xl border border-dashed border-gray-200 bg-white p-12 text-center">
				<p className="typo-t3 text-gray-500">
					Organization Information — design placeholder (backend to be wired later)
				</p>
			</div>
		</div>
	);
}
