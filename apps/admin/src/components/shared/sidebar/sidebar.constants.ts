import { ADMIN_ROUTES } from "@/config";
import type { SidebarItems } from "./sidebar.types";

export const SIDEBAR_WIDTH = "220px";
export const SIDEBAR_WIDTH_ICON = "68px";

export const ADMIN_SIDEBAR_DATA: SidebarItems = {
	UPPER: [
		{
			label: "Dashboard",
			icon: "motivations",
			path: ADMIN_ROUTES.DASHBOARD,
		},
		{
			label: "Organizations",
			icon: "workspace",
			path: ADMIN_ROUTES.ORGANIZATIONS,
		},
		{
			label: "Users",
			icon: "accounts",
			path: ADMIN_ROUTES.USERS,
		},
		{
			label: "Knowledge",
			icon: "knowledge-hub",
			path: ADMIN_ROUTES.KNOWLEDGE,
		},
	],
	LOWER: [
		{
			label: "Role and Permission",
			icon: "all-roles",
			path: ADMIN_ROUTES.ROLES_AND_PERMISSIONS,
		},
		{
			label: "Billing & Plans",
			icon: "plan",
			path: ADMIN_ROUTES.BILLING,
		},
	],
};
