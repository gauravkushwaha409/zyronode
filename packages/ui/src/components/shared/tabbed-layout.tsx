import type React from "react";
import { EmptyState } from "./empty-state";
import type { TabButtonProps, TabbedDashboardApi } from "./tabbed-dashboard";

export interface TabbedLayoutProps<TabId extends string> {
	dashboard: TabbedDashboardApi<TabId>;
	TabButton?: React.ComponentType<TabButtonProps<TabId>>;
	emptyState?: React.ReactNode;
	className?: string;
	tabWrapperProps?: Pick<React.ComponentPropsWithoutRef<"div">, "className">;
	contentWrapperProps?: React.ComponentPropsWithoutRef<"div">;
}

export function TabbedLayout<TabId extends string>({
	dashboard,
	TabButton,
	emptyState,
	className,
	tabWrapperProps,
	contentWrapperProps,
}: TabbedLayoutProps<TabId>) {
	const { tabs, currentTabId, onChange } = dashboard;
	const currentTab = tabs.find((tab) => tab.id === currentTabId);
	const fallbackState = emptyState ?? <EmptyState title="This tab is empty." />;

	return (
		<div className={className}>
			{TabButton && (
				<div {...tabWrapperProps}>
					{tabs.map((tab) => (
						<TabButton
							key={tab.id}
							tabId={tab.id}
							label={tab.label}
							{...(tab.icon ? { icon: tab.icon } : {})}
							isSelected={tab.id === currentTabId}
							onClick={() => onChange(tab.id)}
						/>
					))}
				</div>
			)}
			<div {...contentWrapperProps}>
				{currentTab?.content ? <currentTab.content /> : fallbackState}
			</div>
		</div>
	);
}
