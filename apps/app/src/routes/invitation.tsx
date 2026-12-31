import { createFileRoute } from "@tanstack/react-router";
import { InvitationPage } from "@/pages/_invitation";

interface InvitationSearch {
	token: string;
}

export const Route = createFileRoute("/invitation")({
	validateSearch: (search: Record<string, unknown>): InvitationSearch => ({
		token: typeof search.token === "string" ? search.token : "",
	}),
	component: RouteComponent,
});

function RouteComponent() {
	const { token } = Route.useSearch();
	const { auth } = Route.useRouteContext();
	return <InvitationPage token={token} authErrorCode={auth.error_code} />;
}
