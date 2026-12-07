import { Icon, Typography } from "@package/ui";

/**
 * Billing History with no invoices yet (CI-702): the round icon badge and the
 * two-line message from the design. `EmptyState` has no larger-icon variant
 * and there is no illustration asset, so the badge is drawn here.
 */
export function BillingHistoryEmptyState() {
	return (
		<div className="flex flex-col items-center justify-center gap-6 py-6">
			<span className="flex size-16 items-center justify-center rounded-full bg-linear-to-b from-primary-500 to-primary-700 text-white-base">
				<Icon name="chat-outline" size={32} />
			</span>
			<Typography.T3 className="max-w-85 text-center text-gray-500">
				Your invoices and payment records will appear here once you make your first
				payment.
			</Typography.T3>
		</div>
	);
}
