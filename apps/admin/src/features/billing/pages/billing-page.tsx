import {
	PageHeader,
	TabbedDashboard,
	TabbedDashboardButtons,
} from "@package/ui";
import { useBillingTabs } from "../hooks/use-billing-tabs";

export default function BillingPage() {
	const { step } = useBillingTabs();

	return (
		<section className="relative flex h-full flex-col overflow-hidden">
			<section className="flex min-h-0 flex-1 flex-row">
				<div className="flex flex-1 flex-col overflow-y-auto scrollbar-hover">
					<PageHeader
						title="Billing"
						description="Manage the Stripe product and price catalog for the platform."
						className="px-6 py-6"
					/>
					<TabbedDashboard
						dashboard={step}
						TabButton={TabbedDashboardButtons.UnderlineTextButton}
						render="tabs"
						className="sticky top-0 z-20 bg-white-base backdrop-blur-lg"
						tabWrapperProps={{
							className: "px-6 border-b border-gray-200",
						}}
					/>
					<TabbedDashboard
						dashboard={step}
						TabButton={TabbedDashboardButtons.UnderlineTextButton}
						render="content"
						contentWrapperProps={{ className: "px-6 py-6" }}
					/>
				</div>
			</section>
		</section>
	);
}
