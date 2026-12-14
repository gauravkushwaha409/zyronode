import { useMemo } from "react";
import { getUpcomingInvoice } from "../../helpers/upcoming-invoice";
import { useCurrentSubscription } from "../query/use-current-subscription.query";
import { useListWorkspacePlans } from "../query/use-list-workspace-plans.query";

/**
 * Single source for the upcoming invoice so the Overview block and the
 * "View Invoice" dialog always show the same plan, price and date.
 */
export function useUpcomingInvoice() {
	const { data: subscriptionResponse } = useCurrentSubscription();
	const { data: plansResponse } = useListWorkspacePlans();
	const subscription = subscriptionResponse?.data?.data ?? null;

	const upcoming = useMemo(() => {
		const plans = plansResponse?.data?.data ?? [];
		const plan = plans.find((p) => p.id === subscription?.plan_id) ?? null;
		return getUpcomingInvoice(subscription, plan, plans);
	}, [subscription, plansResponse]);

	return { upcoming, subscription };
}
