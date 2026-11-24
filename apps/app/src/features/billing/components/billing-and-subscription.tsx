import { cn, PageHeader, TabbedLayout } from "@package/ui";
import { useState } from "react";

const BILLING_TABS = [
	{ id: "overview", label: "Overview" },
	{ id: "ai-tokens", label: "AI Actions" },
	{ id: "billing-history", label: "Billing History" },
	{ id: "subscription-history", label: "Subscription History" },
	{ id: "white-labeling", label: "White Labeling" },
	{ id: "settings", label: "Settings" },
] as const;

type BillingTabId = (typeof BILLING_TABS)[number]["id"];

const BillingTabsButton = ({
	label,
	isSelected,
	onClick,
}: {
	tabId: string;
	label: string;
	isSelected: boolean;
	onClick: () => void;
}) => (
	<button
		onClick={onClick}
		className={cn(
			"typo-t2 cursor-pointer font-semibold text-gray-500 px-3.5 py-2 rounded-[6px]",
			isSelected ? "bg-primary-50 text-gray-800" : "hover:bg-primary-25",
		)}
		type="button"
	>
		{label}
	</button>
);

export function BillingAndSubscription({
	organizationId: _organizationId,
}: {
	organizationId: string;
}) {
	const [activeTab, setActiveTab] = useState<BillingTabId>("overview");
	const dashboard = {
		currentTabId: activeTab,
		onChange: setActiveTab,
		tabs: BILLING_TABS.map((tab) => ({ ...tab })),
	} as never;

	return (
		<div className="space-y-6 p-6">
			<PageHeader
				title="Billing & Subscription"
				description="Manage your plan, usage, payment method and invoices."
			/>
			<TabbedLayout dashboard={dashboard} TabButton={BillingTabsButton} />
		</div>
	);
}
