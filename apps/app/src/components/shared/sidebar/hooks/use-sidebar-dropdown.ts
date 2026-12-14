import type { DropdownItem } from "@package/ui";
import { useDropdownWrapper } from "@package/ui";
import { useMemo } from "react";
import { useLogoutMutation } from "@/features/auth/hooks";

export interface UseSidebarDropdownOptions {
	isLoggingOut?: boolean;
}

export function useSidebarDropdown({
	isLoggingOut: externalIsLoggingOut,
}: UseSidebarDropdownOptions = {}) {
	const logoutMutation = useLogoutMutation();
	const isLoggingOut = externalIsLoggingOut ?? logoutMutation.isPending;

	const onLogout = () => {
		logoutMutation.mutate(undefined);
	};

	const items: DropdownItem[] = useMemo(
		() => [
			{
				value: "logout",
				label: isLoggingOut ? "Logging out…" : "Log out",
				leftIcon: { name: "logout", size: 16 },
				onClick: onLogout,
				disabled: isLoggingOut,
			},
		],
		[onLogout, isLoggingOut],
	);

	const dropdown = useDropdownWrapper({
		items,
		defaultValue: undefined,
		paramKey: "sidebar-dropdown",
	});

	return {
		...dropdown,
		isLoggingOut,
	};
}
