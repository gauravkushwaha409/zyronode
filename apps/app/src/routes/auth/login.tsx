import { createFileRoute } from "@tanstack/react-router";
import { redirectAuthenticatedUserToApp } from "@/features/auth/gaurds";
import { LoginPage } from "@/pages/_auth/login";

interface LoginSearch {
	/** Why a social login failed. Set by the server's redirect. */
	error?: string;
}

export const Route = createFileRoute("/auth/login")({
	validateSearch: (search: Record<string, unknown>): LoginSearch => ({
		error: typeof search.error === "string" ? search.error : undefined,
	}),
	component: RouteComponent,
	beforeLoad: ({ context }) => {
		const auth = context.auth;
		if (!auth.isError && auth.user) {
			redirectAuthenticatedUserToApp(auth);
		}
	},
});

function RouteComponent() {
	const { error } = Route.useSearch();
	return <LoginPage socialLoginError={error} />;
}
