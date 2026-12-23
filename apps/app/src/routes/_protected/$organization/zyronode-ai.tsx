import { PageBreadcrumb } from "@package/ui";
import {
	createFileRoute,
	Outlet,
	redirect,
	useRouterState,
} from "@tanstack/react-router";
import { InnerSidebar } from "@/components/shared/inner-sidebar";
import { ZYRONODE_AI_SIDEBAR_DATA } from "@/features/zyronode-ai/constants/zyronode-ai-sidebar.constants";

export const Route = createFileRoute("/_protected/$organization/zyronode-ai")({
	beforeLoad: ({ location, params }) => {
		const isRoot =
			location.pathname === `/${params.organization}/zyronode-ai` ||
			location.pathname === `/${params.organization}/zyronode-ai/`;
		if (isRoot) {
			throw redirect({
				to: "/$organization/zyronode-ai/overview",
				params,
			});
		}
	},
	component: RouteComponent,
});

function RouteComponent() {
	const pathname = useRouterState({
		select: (state) => state.location.pathname,
	});
	const pathSegments =
		pathname.split("/zyronode-ai/").at(1)?.split("/").filter(Boolean) ?? [];
	return (
		<section className="flex flex-row h-full">
			<InnerSidebar pageHeader="Zyronode AI" data={ZYRONODE_AI_SIDEBAR_DATA} />
			<section className="flex-1 flex flex-col h-full min-w-0 min-h-0">
				<PageBreadcrumb pathSegments={pathSegments} icon="zyronode-ai" />
				<div className="min-h-0 flex-1 overflow-y-auto bg-background-base">
					<Outlet />
				</div>
			</section>
		</section>
	);
}
