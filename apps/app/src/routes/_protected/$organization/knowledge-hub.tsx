import { PageBreadcrumb } from "@package/ui";
import {
	createFileRoute,
	Outlet,
	redirect,
	useRouterState,
} from "@tanstack/react-router";
import { InnerSidebar } from "@/components/shared/inner-sidebar";
import { KNOWLEDGE_HUB_SIDEBAR_DATA } from "@/features/knowledge-hub/constants/knowledge-hub-sidebar.constants";

export const Route = createFileRoute("/_protected/$organization/knowledge-hub")(
	{
		beforeLoad: ({ location, params }) => {
			const isRoot =
				location.pathname === `/${params.organization}/knowledge-hub` ||
				location.pathname === `/${params.organization}/knowledge-hub/`;
			if (isRoot) {
				throw redirect({
					to: "/$organization/knowledge-hub/articles",
					params,
				});
			}
		},
		component: RouteComponent,
	},
);

function RouteComponent() {
	const pathname = useRouterState({
		select: (state) => state.location.pathname,
	});
	const pathSegments =
		pathname.split("/knowledge-hub/").at(1)?.split("/").filter(Boolean) ?? [];
	return (
		<section className="flex flex-row h-full">
			<InnerSidebar pageHeader="Knowledge Hub" data={KNOWLEDGE_HUB_SIDEBAR_DATA} />
			<section className="flex-1 flex flex-col h-full min-w-0 min-h-0">
				<PageBreadcrumb pathSegments={pathSegments} icon="knowledge-hub" />
				<div className="min-h-0 flex-1 overflow-y-auto bg-background-base">
					<Outlet />
				</div>
			</section>
		</section>
	);
}
