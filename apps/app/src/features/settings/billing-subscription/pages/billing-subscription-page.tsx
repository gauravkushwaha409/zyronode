import {
	PageHeader,
	TabbedDashboard,
	TabbedDashboardButtons,
} from "@package/ui";
import {
	BillingAccessGate,
	ViewOnlyBanner,
} from "@/features/settings/billing-subscription/components/billing-access-gate";
import { RenderSubscriptionDialog } from "@/features/settings/billing-subscription/components/dialog/render-subscription-dialog";
import { useRecordBillingView } from "@/features/settings/billing-subscription/hooks/custom/use-record-billing-view";
import { useSubscriptionTabs } from "@/features/settings/billing-subscription/hooks/custom/use-subscription-tabs";

export default function BillingSubscriptionPage() {
	const { step } = useSubscriptionTabs();
	useRecordBillingView();

	return (
		<BillingAccessGate>
			<RenderSubscriptionDialog />
			<section className="flex flex-col h-full relative overflow-hidden">
				<section className="flex-1 flex flex-row min-h-0">
					<div className="flex flex-col flex-1 overflow-y-auto scrollbar-hover">
						<PageHeader
							title="Billing & Subscription"
							description="Manage your plan, usage, payment method and invoices."
							className="px-11 py-6"
						/>
						<div className="px-11 flex flex-col gap-3">
							<ViewOnlyBanner />
						</div>
						<TabbedDashboard
							dashboard={step}
							TabButton={TabbedDashboardButtons.UnderlineTextButton}
							className="sticky top-0 bg-white-base backdrop-blur-lg z-20"
							tabWrapperProps={{
								className: "px-11 border-b border-gray-200",
							}}
							render="tabs"
						/>
						
						{/* View-only members get every tab with its change controls left
                out (see useBillingAccess at each control). */}
						<TabbedDashboard
							dashboard={step}
							TabButton={TabbedDashboardButtons.UnderlineTextButton}
							render="content"
						/>
					</div>
				</section>
			</section>
		</BillingAccessGate>
	);
}
