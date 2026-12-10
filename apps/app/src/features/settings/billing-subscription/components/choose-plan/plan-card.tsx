import { Button, Icon, Typography } from "@package/ui";
import { cn } from "@package/ui/lib/utils";
import { intervalSuffix } from "../../helpers/billing-interval";
import { planHighlights } from "../../helpers/plan-highlights";
import { planDescription } from "../../helpers/plan-tier";
import { useBillingAccess } from "../../hooks/custom/use-billing-access";
import { useBillingNavigation } from "../../hooks/custom/use-billing-navigation";
import {
	useDowngradeReviewDialog,
	useUpgradeReviewDialog,
} from "../../hooks/dialog/use-subscription-dialog";
import { useStartTrialMutation } from "../../hooks/mutation/use-start-trial.mutation";
import { useCurrentCheckoutAttempt } from "../../hooks/query/use-current-checkout-attempt.query";
import type { BillingPlan, WorkspaceBillingPlan } from "../../types/plan.types";
import type { SubscriptionStatus } from "../../types/subscription.types";

export function PlanCard({
	planKey,
	plan,
	currentPlan,
	currentPlanId,
	currentPlanKey,
	isDowngrade,
	subscriptionStatus,
	canStartTrial,
	trialDays,
	previousPlanName,
	onSelect,
}: {
	planKey: string;
	plan: WorkspaceBillingPlan;
	currentPlan: BillingPlan | null;
	currentPlanId: string | null;
	currentPlanKey: string;
	// Whether this tier is cheaper than the organization's current tier.
	isDowngrade: boolean;
	subscriptionStatus: SubscriptionStatus | null;
	canStartTrial: boolean;
	/** The platform's trial length, shown on the trial button. */
	trialDays?: number | null | undefined;
	/** The next cheaper tier's name; paid cards open with "Everything in X plus". */
	previousPlanName?: string | null | undefined;
	onSelect: (plan: BillingPlan) => void;
}) {
	// Choose Plan needs Manage billing; a view-only member sees the plans only.
	const { access } = useBillingAccess();
	const upgradeReviewDialog = useUpgradeReviewDialog();
	const downgradeReviewDialog = useDowngradeReviewDialog();
	const { goToCheckout } = useBillingNavigation();
	const startTrialMutation = useStartTrialMutation();
	const { data: attemptResponse } = useCurrentCheckoutAttempt();
	const openAttempt = attemptResponse?.data?.data ?? null;

	const description = planDescription(planKey);
	// A cancelled/expired subscription keeps its old plan_id (the backend
	// never resets it -- see BillingSubscriptionEntity.cancel()/expire()),
	// so without the status check this tier's own card would show
	// "Current Plan" (disabled) and block re-subscribing to it.
	// A plan being trialed can still be bought: purchasing converts the trial.
	const canPurchase = plan.can_purchase;
	const isTrialing = subscriptionStatus === "trialing";
	const isCurrent =
		currentPlanId === plan.id &&
		subscriptionStatus !== "cancelled" &&
		subscriptionStatus !== "expired" &&
		!(isTrialing && canPurchase);
	// Upgrade/downgrade preview and execute both require an already-active,
	// Stripe-billed subscription to prorate against (see backend
	// UpgradeSubscriptionUseCase/ScheduleDowngradeUseCase._get_active_paid_subscription).
	// A free-plan org has no Stripe subscription at all, and a trialing org's
	// subscription isn't "active" yet -- both must go through Checkout instead.
	const needsCheckout =
		currentPlanKey === "free" || subscriptionStatus !== "active";

	// A paid plan with no active Stripe price can't be subscribed to,
	// upgraded or downgraded to -- the backend rejects each of those with
	// "no active Stripe price configured yet". Starting a trial needs no
	// Stripe price, so it stays available.
	const isUnavailable =
		!isCurrent &&
		!canStartTrial &&
		plan.price > 0 &&
		!plan.has_active_stripe_price;

	// No dead ends: where checkout is the way in but the backend says this plan
	// cannot be bought (Free, or a live paid subscription), no action shows.
	const hasNoAction =
		needsCheckout &&
		!canPurchase &&
		!canStartTrial &&
		!isCurrent &&
		!isUnavailable;
	// Starting a trial leads the card; buying outright is the second action.
	const showPurchaseNextToTrial = canStartTrial && canPurchase;

	function generateBtnText() {
		switch (true) {
			case isCurrent:
				return "Current Plan";
			case isUnavailable:
				return "Not available yet";
			case canStartTrial:
				return trialDays
					? `Start Free Trial (${trialDays} ${trialDays === 1 ? "day" : "days"})`
					: "Start Free Trial";
			case needsCheckout:
				return "Purchase Plan";
			case isDowngrade:
				return `Downgrade to ${plan.name}`;
			default:
				return `Upgrade to ${plan.name}`;
		}
	}
	function goPurchase() {
		// The same plan and cycle as the unfinished checkout continues it.
		goToCheckout(
			openAttempt?.plan_id === plan.id
				? { plan: plan.id, attempt: openAttempt.attempt_uuid }
				: { plan: plan.id },
		);
	}
	function handleAction() {
		if (isCurrent || isUnavailable) return;
		if (canStartTrial) {
			startTrialMutation.mutate({ plan_id: plan.id });
			return;
		}
		if (needsCheckout) {
			goPurchase();
			return;
		}
		if (!currentPlan) return;
		if (isDowngrade) {
			downgradeReviewDialog.open({ currentPlan, selectedPlan: plan });
			return;
		}
		upgradeReviewDialog.open({ currentPlan, selectedPlan: plan });
	}
	const isStarterPlan = planKey === "starter";
	const isDisabled = isCurrent || isUnavailable;
	return (
		<PlanCardShell recommended={isStarterPlan}>
			<div className="flex flex-col gap-6 p-6 pb-3">
				<div className="flex flex-col gap-4">
					<PlanCardHeading name={plan.name} description={description} />
					<div className="flex items-baseline">
						<Typography.H3 weight="semibold" className="text-gray-950">
							{formatPlanPrice(plan.price, plan.currency)}
						</Typography.H3>
						<Typography.T5 className="text-gray-500">
							{intervalSuffix(plan.interval)}
						</Typography.T5>
					</div>
				</div>

				{access === "full" && !hasNoAction && (
					<div className="flex flex-col gap-2">
						<Button
							size="xs"
							variant={
								isDisabled || (isDowngrade && !needsCheckout) ? "secondary" : "default"
							}
							className="w-full"
							disabled={isDisabled}
							isPending={canStartTrial && startTrialMutation.isPending}
							onClick={() => {
								handleAction();
								onSelect(plan);
							}}
						>
							<Typography.T5 weight="semibold">{generateBtnText()}</Typography.T5>
							<Icon name="send-to-customer" size={16} />
						</Button>
						{showPurchaseNextToTrial && (
							<Button
								size="xs"
								variant="secondary"
								className="w-full"
								onClick={() => {
									goPurchase();
									onSelect(plan);
								}}
							>
								<Typography.T5 weight="semibold">Purchase Plan</Typography.T5>
							</Button>
						)}
					</div>
				)}
			</div>

			<PlanFeatureList
				features={planHighlights(plan)}
				previousPlanName={previousPlanName}
			/>
		</PlanCardShell>
	);
}

/** Whole-dollar prices drop the cents ("$35"), others keep them. */
export function formatPlanPrice(price: number, currency: string) {
	return new Intl.NumberFormat("en-US", {
		style: "currency",
		currency: currency.toUpperCase(),
		minimumFractionDigits: Number.isInteger(price) ? 0 : 2,
	}).format(price / 100);
}

/** The fixed 318x420 card every tier (and Enterprise) is drawn in. */
export function PlanCardShell({
	recommended = false,
	children,
}: {
	recommended?: boolean;
	children: React.ReactNode;
}) {
	return (
		<section className="relative h-[420px] w-[318px] shrink-0 snap-start">
			<div
				className={cn(
					"flex h-full flex-col overflow-hidden rounded-[12px] border border-gray-300 bg-white-base",
					recommended && "border-3 border-primary-200 pt-2",
				)}
			>
				{recommended && (
					<div
						style={{
							borderRadius: "0 0 6px 6px",
							background:
								"radial-gradient(1125% 25.57% at 100% 50%, #0FEFFE 0%, #0091FA 100%)",

							boxShadow:
								"2px 0 1px 0 rgba(15, 238, 255, 0.30), 0 0 2px 0 rgba(0, 0, 0, 0.20)",
						}}
						className="absolute right-6 z-10 top-0 px-3 py-1 h-[28px] w-[110px] text-white text-xs font-medium"
					>
						Recommended
					</div>
				)}
				{children}
			</div>
		</section>
	);
}

export function PlanCardHeading({
	name,
	description,
}: {
	name: string;
	description: string;
}) {
	return (
		<div className="flex min-h-[60px] flex-col gap-0.5">
			<Typography.T2 weight="semibold" className="text-gray-950">
				{name}
			</Typography.T2>
			{description && (
				<Typography.T4 className="line-clamp-2 text-gray-500 font-normal italic">
					{description}
				</Typography.T4>
			)}
		</div>
	);
}

/** The card's feature list; it scrolls inside the card when it is long. */
export function PlanFeatureList({
	features,
	previousPlanName,
}: {
	features: string[];
	previousPlanName?: string | null | undefined;
}) {
	const lines = previousPlanName
		? [`Everything in ${previousPlanName} plus`, ...features]
		: features;
	return (
		<ul className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-6 pt-3 pb-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
			{lines.map((feature) => (
				<li key={feature} className="flex items-center gap-4">
					<span className="flex size-[26px] shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-500">
						<Icon name="tick" size={16} />
					</span>
					<Typography.T4 className="text-gray-950 font-medium">
						{feature}
					</Typography.T4>
				</li>
			))}
		</ul>
	);
}
