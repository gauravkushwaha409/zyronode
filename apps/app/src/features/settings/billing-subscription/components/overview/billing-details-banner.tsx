import { Button, Icon, Typography } from "@package/ui";
import { useNavigate } from "@tanstack/react-router";
import { useBillingAccess } from "../../hooks/custom/use-billing-access";
import { useBillingDetailsEditDialog } from "../../hooks/dialog/use-subscription-dialog";
import { useCurrentSubscription } from "../../hooks/query/use-current-subscription.query";

/**
 * Asks Owners and Billing members for a billing address while tax is on and
 * none is saved. The server sets `billing_details_missing` only for callers
 * with Manage billing, so nobody else ever sees it.
 */
export function BillingDetailsBanner() {
	const { data } = useCurrentSubscription();
	const editing = useBillingDetailsEditDialog();
	const navigate = useNavigate();
	// A cached read from before Manage billing was removed can still carry the
	// flag, so the banner also checks the member's access.
	const { access } = useBillingAccess();

	if (access !== "full" || !data?.data?.data?.billing_details_missing) {
		return null;
	}

	function openBillingDetails() {
		editing.open();
		// Same search param the tab bar writes.
		navigate({
			search: (previous: Record<string, unknown>) => ({
				...previous,
				"subscription-tab": "settings",
			}),
		} as never);
	}

	return (
		<section
			aria-label="Billing details needed"
			className="flex flex-col gap-4 rounded-[12px] border border-warning-200 bg-warning-25 p-5 sm:flex-row sm:items-center sm:justify-between"
		>
			<div className="flex items-start gap-3">
				<Icon name="alert" size={18} className="mt-0.5 shrink-0 text-warning-600" />
				<Typography.T3 className="text-gray-800">
					Add your billing details so tax can be calculated on your invoices.
				</Typography.T3>
			</div>
			<Button className="shrink-0" onClick={openBillingDetails}>
				Add billing details
			</Button>
		</section>
	);
}
