import { useTabbedDashboard } from "@package/hooks";
import {
	BillingHistory,
	Overview,
	SubscriptionHistory,
} from "../../components/tabs";

export const SUBSCRIPTION_TABS = [
	{ id: "overview", label: "Overview", content: Overview },
	{ id: "billing-history", label: "Billing History", content: BillingHistory },
	{
		id: "subscription-history",
		label: "Subscription History",
		content: SubscriptionHistory,
	},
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
