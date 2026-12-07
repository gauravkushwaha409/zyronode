import {
	Badge,
	Button,
	Icon,
	PageHeader,
	Skeleton,
	Typography,
} from "@package/ui";
import { useMemo, useState } from "react";
import {
	BillingAccessGate,
	ViewOnlyBanner,
} from "@/features/settings/billing-subscription/components/billing-access-gate";
import {
	CompareFeatures,
	EnterprisePlanCard,
	PlanCard,
	PlanCardSlider,
} from "@/features/settings/billing-subscription/components/choose-plan";
import { DowngradeReviewDialog } from "@/features/settings/billing-subscription/components/dialog/downgrade-review-dialog";
import { UpgradeReviewDialog } from "@/features/settings/billing-subscription/components/dialog/upgrade-review-dialog";
import { TrialEndedBanner } from "@/features/settings/billing-subscription/components/trial-ended-banner";
import {
	planTierKey,
	selfServeTiers,
} from "@/features/settings/billing-subscription/helpers/plan-tier";
import { useCurrentSubscription } from "@/features/settings/billing-subscription/hooks/query/use-current-subscription.query";
import { useListWorkspacePlans } from "@/features/settings/billing-subscription/hooks/query/use-list-workspace-plans.query";

export default function ChoosePlanPage() {
	const [interval, setInterval] = useState<"monthly" | "annually">("monthly");

	const { data: plansResponse, isLoading: isPlansLoading } =
		useListWorkspacePlans();
	const { data: subscriptionResponse } = useCurrentSubscription();

	const plans = plansResponse?.data?.data ?? [];
	const currentPlanId = subscriptionResponse?.data?.data?.plan_id ?? null;
	const trialUsed = subscriptionResponse?.data?.data?.trial_used_at != null;
	// The backend decides who may start a trial; the plan says if it offers one.
	const canStartTrialNow =
		subscriptionResponse?.data?.data?.can_start_trial === true;
	const subscriptionStatus = subscriptionResponse?.data?.data?.status ?? null;
	const trialState = subscriptionResponse?.data?.data?.trial_state ?? null;

	// One card per tier the API returns (by slug, cheapest first), labelled
	// with the API's own plan name, so a plan is never dropped or renamed.
	const tiers = useMemo(() => selfServeTiers(plans), [plans]);

	const currentPlan = useMemo(
		() => plans.find((plan) => plan.id === currentPlanId) ?? null,
		[plans, currentPlanId],
	);

	const currentPlanKey = currentPlan ? planTierKey(currentPlan) : "free";
	const currentTierIndex = tiers.findIndex((t) => t.key === currentPlanKey);

	// Every contact-sales plan shows, not just the first one: an active plan
	// with no price (CI-420) is also is_contact_sales, and was previously
	// dropped by a singular `.find()` here once a real Enterprise plan existed.
	const contactSalesPlans = plans.filter((plan) => plan.is_contact_sales);

	return (
		<BillingAccessGate>
			<div className="flex flex-col gap-5 items-start px-[44px] py-6">
				<UpgradeReviewDialog />
				<DowngradeReviewDialog />
				<Button
					variant="ghost"
					className="w-fit border border-gray-200 text-gray-800 text-[12px]"
					leftIcon="arrow-left"
					onClick={() => window.history.back()}
				>
					Back
				</Button>
				<div className="flex items-center justify-between w-full">
					<PageHeader
						title="Choose your plan"
						description="Pick the plan that fits your team. You can change it any time."
					/>
					<div className="rounded-full border border-gray-200 bg-gray-50 p-1 w-[400px] grid grid-cols-2">
						<Button
							variant={interval === "monthly" ? "primary-shade" : "ghost"}
							className="rounded-full w-full text-[13px]"
							onClick={() => setInterval("monthly")}
						>
							Monthly
						</Button>
						<Button
							variant={interval === "annually" ? "primary-shade" : "ghost"}
							className="rounded-full w-full  text-[13px]"
							onClick={() => setInterval("annually")}
						>
							Yearly{" "}
							<Badge variant={"success"} className=" rounded-full text-xs h-[22px]">
								20% OFF
							</Badge>
						</Button>
					</div>
				</div>
				{/* Under the title, as on the main billing page. */}
				<ViewOnlyBanner />
				<TrialEndedBanner />
				{trialUsed && currentPlanKey === "free" && trialState !== "ended" && (
					<div className="flex items-center gap-2 w-full rounded-[8px] border border-warning-200 bg-warning-25 px-4 py-3">
						<Icon name="more" size={16} className="text-warning-600" />
						<Typography.T4 className="text-warning-700">
							You've already used your free trial. Choose a plan below to continue.
						</Typography.T4>
					</div>
				)}
				{subscriptionStatus === "trialing" && (
					<div className="flex items-center gap-2 w-full rounded-[8px] border border-primary-200 bg-primary-25 px-4 py-3">
						<Icon name="more" size={16} className="text-primary-600" />
						<Typography.T4 className="text-primary-700">
							Purchasing a plan ends your free trial now. Unused trial days are not
							carried over.
						</Typography.T4>
					</div>
				)}
				{isPlansLoading ? (
					<div className="flex w-full gap-6 overflow-hidden">
						{["free", "starter", "business", "enterprise"].map((key) => (
							<Skeleton key={key} className="h-[420px] w-[318px] shrink-0" />
						))}
					</div>
				) : (
					<PlanCardSlider>
						{tiers.map(({ key, plans: tierPlans }, tierIndex) => {
							const plan =
								tierPlans.find((p) => p.interval === interval) ?? tierPlans[0];
							if (!plan) return null;
							return (
								<PlanCard
									key={key}
									planKey={key}
									plan={plan}
									currentPlan={currentPlan}
									currentPlanId={currentPlanId}
									currentPlanKey={currentPlanKey}
									isDowngrade={tierIndex < currentTierIndex}
									subscriptionStatus={subscriptionStatus}
									canStartTrial={
										canStartTrialNow && key !== "free" && plan.trial_enabled === true
									}
									trialDays={plan.trial_days}
									previousPlanName={tiers[tierIndex - 1]?.plans[0]?.name}
									onSelect={() => {}}
								/>
							);
						})}
						{contactSalesPlans.map((plan) => (
							<EnterprisePlanCard
								key={plan.id}
								plan={plan}
								previousPlanName={tiers.at(-1)?.plans[0]?.name}
							/>
						))}
					</PlanCardSlider>
				)}
				{!isPlansLoading && <CompareFeatures plans={plans} interval={interval} />}
			</div>
		</BillingAccessGate>
	);
}
