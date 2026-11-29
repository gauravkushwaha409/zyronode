import { useTabbedDashboard } from "@package/hooks";
import { PricesList } from "../components/prices-list";
import { ProductsList } from "../components/products-list";

export const BILLING_TABS = [
	{ id: "products", label: "Products", content: ProductsList },
	{ id: "prices", label: "Prices", content: PricesList },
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
