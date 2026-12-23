import { createFileRoute } from "@tanstack/react-router";
import { KnowledgeFilesPage } from "@/features/knowledge-hub/files/components/knowledge-files-page";

export const Route = createFileRoute(
	"/_protected/$organization/zyronode-ai/files",
)({
	component: RouteComponent,
});

function RouteComponent() {
	const params = Route.useParams();
	const organizationId = params.organization ?? "";

	return <KnowledgeFilesPage organizationId={organizationId} />;
}