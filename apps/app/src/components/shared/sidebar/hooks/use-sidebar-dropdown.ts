import type { DropdownItem } from "@package/ui";
import { useDropdownWrapper } from "@package/ui";
import { useNavigate, useParams } from "@tanstack/react-router";
import { useMemo } from "react";
import { useLogoutMutation } from "@/features/auth/hooks";
import type { FileRouteTypes } from "@/routeTree.gen";

export interface UseSidebarDropdownOptions {
	isLoggingOut?: boolean;
}

export function useSidebarDropdown({
	isLoggingOut: externalIsLoggingOut,
}: UseSidebarDropdownOptions = {}) {
	const navigate = useNavigate();
	const { organization } = useParams({ strict: false });
	const logoutMutation = useLogoutMutation();
	const isLoggingOut = externalIsLoggingOut ?? logoutMutation.isPending;

	const onLogout = () => {
		logoutMutation.mutate(undefined, {
			onSuccess: () => {
				navigate({ to: "/auth/login" });
			},
		});
	};

	type SidebarDropdownRoute = FileRouteTypes["to"];

	const routeMap: Record<string, SidebarDropdownRoute> = {
		"account-settings":
			"/$organization/settings/account-settings/account-information",
		"organization-settings":
			"/$organization/settings/organization-settings/organization-information",
		billing:
			"/$organization/settings/organization-settings/billing-and-subscription",
		"team-management": "/$organization/settings/team-management",
	};

	const onNavigateTo = (to: SidebarDropdownRoute) => {
		organization &&
			navigate({
				to,
				params: { organization },
				replace: true,
			});
	};

	const items: DropdownItem[] = useMemo(
		() => [
			{
				value: "account-settings",
				label: "Account Setting",
				leftIcon: { name: "account-security", size: 16 },
				onClick: () => onNavigateTo(routeMap["account-settings"]),
			},
			{
				value: "organization-settings",
				label: "Organization Setting",
				leftIcon: { name: "settings", size: 16 },
				onClick: () => onNavigateTo(routeMap["organization-settings"]),
			},
			{
				value: "billing",
				label: "Billing & Subscription",
				leftIcon: { name: "plan", size: 16 },
				onClick: () => onNavigateTo(routeMap.billing),
			},
			{
				value: "team-management",
				label: "Team Management",
				leftIcon: { name: "team", size: 16 },
				onClick: () => onNavigateTo(routeMap["team-management"]),
			},
			{
				value: "logout",
				label: isLoggingOut ? "Logging out…" : "Log out",
				leftIcon: { name: "logout", size: 16 },
				onClick: onLogout,
				disabled: isLoggingOut,
			},
		],
		[onNavigateTo, onLogout, isLoggingOut, organization],
	);

	const dropdown = useDropdownWrapper({
		items,
		defaultValue: undefined,
		paramKey: null,
	});

	return {
		...dropdown,
		isLoggingOut,
	};
}
