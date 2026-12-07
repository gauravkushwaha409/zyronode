import { Icon, Skeleton, Typography } from "@package/ui";
import type { ReactNode } from "react";
import { useBillingAccess } from "../hooks/custom/use-billing-access";
import { useBillingAccessRefusals } from "../hooks/custom/use-billing-access-refusals";
import { BillingLockPage } from "./billing-lock";
import { OverviewSkeleton } from "./overview/overview-states";

const VIEW_ONLY_COPY =
	"You can view billing. Only the Owner or a Billing member can make changes.";

export function BillingAccessGate({ children }: { children: ReactNode }) {
	const { access, isLoading } = useBillingAccess();
	useBillingAccessRefusals();

	if (isLoading) {
		return (
			<div className="flex flex-col gap-6 px-11 py-6">
				<div className="flex flex-col gap-3">
					<Skeleton className="h-5 w-48" />
					<Skeleton className="h-4 w-80" />
				</div>
				<OverviewSkeleton />
			</div>
		);
	}

	if (access === "blocked") return <BillingLockPage />;

	return <>{children}</>;
}

/**
 * The view-only line under the page title. A view-only member gets no change
 * controls at all: each one is left out where it is rendered, by
 * `useBillingAccess` (`access === 'full'`).
 */
export function ViewOnlyBanner() {
	const { access, isLoading } = useBillingAccess();
	if (isLoading || access !== "view-only") return null;

	return (
		<div className="flex items-center gap-2 rounded-lg border border-primary-200 bg-primary-50 px-4 py-3">
			<Icon name="alert" size={16} className="text-primary-600 shrink-0" />
			<Typography.T4 className="text-primary-700">{VIEW_ONLY_COPY}</Typography.T4>
		</div>
	);
}
