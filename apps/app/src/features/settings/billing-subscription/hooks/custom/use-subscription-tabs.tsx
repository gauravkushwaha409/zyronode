import { useTabbedDashboard } from "@package/hooks";
import {
	AiActions,
	BillingHistory,
	Overview,
	Settings,
	SubscriptionHistory,
	WhiteLabeling,
} from "../../components/tabs";

export const SUBSCRIPTION_TABS = [
	{ id: "overview", label: "Overview", content: Overview },
	{ id: "ai-tokens", label: "AI Actions", content: AiActions },
	{ id: "billing-history", label: "Billing History", content: BillingHistory },
	{
		id: "subscription-history",
		label: "Subscription History",
		content: SubscriptionHistory,
	},
	{
		id: "white-labeling",
		label: "White labeling",
		content: WhiteLabeling,
	},
	{ id: "settings", label: "Settings", content: Settings },
] as const;

export function useSubscriptionTabs() {
	const step = useTabbedDashboard({
		tabs: SUBSCRIPTION_TABS,
		defaultTabId: "overview",
		paramKey: "subscription-tab",
	});
	return {
		step,
	};
}
