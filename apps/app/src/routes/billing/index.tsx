import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/billing/")({
	beforeLoad: ({ context }) => {
		const auth = context.auth;
		const currentUser = auth.user?.data?.data;

		if (!auth.isError && currentUser?.id && currentUser.lastOrgId) {
			throw redirect({
				to: "/$organization/settings/organization-settings/billing-and-subscription",
				params: { organization: currentUser.lastOrgId },
			});
		}

		throw redirect({ to: "/auth/login" });
	},
	component: () => null,
});
