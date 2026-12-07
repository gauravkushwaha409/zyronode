import { useEffect, useRef } from "react";
import { useRecordBillingViewedMutation } from "../mutation/use-record-billing-viewed.mutation";
import { useBillingAccess } from "./use-billing-access";

/**
 * Records one `billing.viewed` per mount of Billing & Subscription, with a
 * fresh `view_id`, once the member's access is known and is not `blocked`.
 * Tab switches and query refetches keep the page mounted, so they add no
 * entry; the lock page never calls it.
 */
export function useRecordBillingView() {
	const { access, isLoading } = useBillingAccess();
	const { mutate } = useRecordBillingViewedMutation();
	const viewId = useRef<string | null>(null);

	useEffect(() => {
		if (isLoading || access === "blocked" || viewId.current) return;
		viewId.current = crypto.randomUUID();
		mutate(
			{ view_id: viewId.current },
			{
				onError: (error) => {
					console.error("Failed to record the billing page view", error);
				},
			},
		);
	}, [access, isLoading, mutate]);
}
