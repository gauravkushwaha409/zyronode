import { Button, Icon, Typography } from "@package/ui";
import { useMemo } from "react";
import { trialEndedOffer } from "../helpers/trial-ended-offer";
import { useBillingAccess } from "../hooks/custom/use-billing-access";
import { useBillingNavigation } from "../hooks/custom/use-billing-navigation";
import { useCurrentSubscription } from "../hooks/query/use-current-subscription.query";
import { useListWorkspacePlans } from "../hooks/query/use-list-workspace-plans.query";

/**
 * "Your trial ended": shown on Current Plan and Choose Plan while the backend
 * reports `trial_state: "ended"` (back on Free, trial expired, never paid).
 * Nothing is stored: once the workspace buys a plan the state is no longer
 * true and the banner is gone. Only members who manage billing see it, since
 * it offers a purchase.
 */
export function TrialEndedBanner() {
	const { access, isLoading } = useBillingAccess();
	const canManage = !isLoading && access === "full";
	const { data: subscriptionResponse } = useCurrentSubscription({
		enabled: canManage,
	});
	const subscription = canManage ? subscriptionResponse?.data?.data : null;
	const isEnded = subscription?.trial_state === "ended";
	const { data: plansResponse } = useListWorkspacePlans({
		enabled: isEnded,
	});
	const { goToCheckout } = useBillingNavigation();

	const trialedPlanId = subscription?.trialed_plan_id ?? null;
	const offer = useMemo(
		() => trialEndedOffer(plansResponse?.data?.data ?? [], trialedPlanId),
		[plansResponse, trialedPlanId],
	);

	if (!isEnded) return null;

	return (
		<section
			aria-label="Your trial ended"
			className="flex w-full flex-col gap-4 rounded-[12px] border border-warning-200 bg-warning-25 p-5"
		>
			<div className="flex items-start gap-3">
				<Icon name="alert" size={18} className="mt-0.5 shrink-0 text-warning-600" />
				<div className="flex flex-col gap-0.5">
					<Typography.T3 weight="semibold" className="text-gray-900">
						Your trial ended
					</Typography.T3>
					<Typography.T3 className="text-gray-800">
						Your workspace is back on the Free plan. Purchase a plan to keep using
						your paid features. Workspace data on the Free plan is not kept
						indefinitely, so choose a plan soon.
					</Typography.T3>
				</div>
			</div>
			{offer.length > 0 && (
				<div className="flex flex-wrap gap-2">
					{offer.map((plan, index) => (
						<Button
							key={plan.id}
							size="xs"
							variant={index === 0 ? "default" : "secondary"}
							onClick={() => goToCheckout({ plan: plan.id })}
						>
							Purchase Plan: {plan.name}
						</Button>
					))}
				</div>
			)}
		</section>
	);
}
