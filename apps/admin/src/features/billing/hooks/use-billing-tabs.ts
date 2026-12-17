import { useTabbedDashboard } from "@package/hooks";
import { SubscriptionsList } from "../../plans/components/subscription-list";
import { BillingSettings } from "../components/billing-settings";
import { PricesList } from "../components/prices-list";
import { ProductsList } from "../components/products-list";

export const BILLING_TABS = [
	{ id: "products", label: "Products", content: ProductsList },
	{ id: "prices", label: "Prices", content: PricesList },
	{ id: "subscriptions", label: "Subscriptions", content: SubscriptionsList },
	{ id: "settings", label: "Settings", content: BillingSettings },
] as const;

export function useBillingTabs() {
	const step = useTabbedDashboard({
		tabs: BILLING_TABS,
		defaultTabId: "products",
		paramKey: "billing-tab",
	});
	return {
		step,
	};
}
