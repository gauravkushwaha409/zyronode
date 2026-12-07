import type { IconName } from "@package/icons";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useCallback } from "react";

interface TabConfigItem<TabId extends string> {
	id: TabId;
	label: string;
	content: React.ElementType;
	icon?: IconName;
}

export interface TabbedDashboardApi<TabId extends string> {
	readonly tabs: readonly TabConfigItem<TabId>[];
	readonly currentTabId: TabId;
	readonly onChange: (tabId: TabId) => void;
}

interface UseTabbedDashboardOptions<TabId extends string> {
	tabs: readonly TabConfigItem<TabId>[];
	defaultTabId?: TabId;
	paramKey?: string;
}

export function useTabbedDashboard<TabId extends string>({
	tabs,
	defaultTabId,
	paramKey = "tab",
}: UseTabbedDashboardOptions<TabId>): TabbedDashboardApi<TabId> {
	const navigate = useNavigate();
	const search = useSearch({ strict: false }) as Record<string, unknown>;

	const rawTabId = search[paramKey] as TabId | undefined;
	const validIds = new Set(tabs.map((t) => t.id));
	const currentTabId = (
		rawTabId !== undefined && validIds.has(rawTabId)
			? rawTabId
			: (defaultTabId ?? tabs[0]?.id)
	) as TabId;

	const onChange = useCallback(
		(tabId: TabId) => {
			navigate({
				search: (prev: Record<string, unknown>) => ({
					...prev,
					[paramKey]: tabId,
				}),
				replace: true,
			} as never);
		},
		[navigate, paramKey],
	);

	return { tabs, currentTabId, onChange };
}
