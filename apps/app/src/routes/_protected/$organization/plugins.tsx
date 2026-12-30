import { createFileRoute } from "@tanstack/react-router";
import { PluginsPage, pluginsSearchSchema } from "@/features/plugins";

export const Route = createFileRoute("/_protected/$organization/plugins")({
	validateSearch: pluginsSearchSchema,
	component: RouteComponent,
});

function RouteComponent() {
	const { organization } = Route.useParams();
	return <PluginsPage organizationId={organization} />;
}
