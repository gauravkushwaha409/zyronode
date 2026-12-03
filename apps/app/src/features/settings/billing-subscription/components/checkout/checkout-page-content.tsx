import { Badge, Button, PageHeader, Skeleton } from "@package/ui";
import { useMemo, useRef } from "react";
import { checkoutErrorMessage } from "../../helpers/checkout-errors";
import { useBillingAccess } from "../../hooks/custom/use-billing-access";
import { useBillingNavigation } from "../../hooks/custom/use-billing-navigation";
import { useCreateCheckoutSessionMutation } from "../../hooks/mutation/use-create-checkout-session.mutation";
import { useCheckoutPreview } from "../../hooks/query/use-checkout-preview.query";
import { useCurrentSubscription } from "../../hooks/query/use-current-subscription.query";
import { useListBillingPlans } from "../../hooks/query/use-list-billing-plans.query";
import type {
	CheckoutPreview,
	CheckoutSearch,
} from "../../types/checkout.types";
import type { BillingPlan } from "../../types/plan.types";
import { CheckoutNotice } from "./checkout-notice";
import { CheckoutOrderSummary } from "./checkout-order-summary";

type Interval = BillingPlan["interval"];

/** A paid plan with no Stripe price (or contact-sales) cannot be bought. */
export function isPlanPurchasable(plan: BillingPlan) {
	return (
		plan.is_active &&
		!plan.is_contact_sales &&
		plan.price > 0 &&
		plan.has_active_stripe_price
	);
}

export function CheckoutPageContent({ search }: { search: CheckoutSearch }) {
	const { goToOverview, goToChoosePlan, goToCheckout } = useBillingNavigation();
	const { access } = useBillingAccess();
	const { data: plansResponse, isLoading: isPlansLoading } =
		useListBillingPlans();
	const { data: subscriptionResponse } = useCurrentSubscription();

	const plans = plansResponse?.data?.data ?? [];
	const subscription = subscriptionResponse?.data?.data ?? null;
	const plan = plans.find((candidate) => candidate.id === search.plan) ?? null;

	const siblings = useMemo(
		() =>
			plan
				? plans.filter(
						(candidate) => candidate.name.toLowerCase() === plan.name.toLowerCase(),
					)
				: [],
		[plans, plan],
	);

	const purchasable = plan !== null && isPlanPurchasable(plan);

	const preview = useCheckoutPreview(purchasable ? plan.id : null);

	// A refused preview carries the full-price summary next to the refusal.
	// A rate-limited one carries none: the last summary stays on screen.
	const previewError = preview.error;
	const previewData: CheckoutPreview | undefined =
		preview.data?.data?.data ??
		previewError?.response?.data?.errors?.summary ??
		undefined;
	const lastQuote = useRef<CheckoutPreview | undefined>(undefined);
	if (previewData) lastQuote.current = previewData;
	// The card form stays mounted on any quote, whatever plan it was for.
	const anyQuote = previewData ?? lastQuote.current;
	// What the summary may show: this plan's quote.
	const matchesNow = (candidate: CheckoutPreview | undefined) =>
		candidate && candidate.plan_id === plan?.id ? candidate : undefined;
	const summaryQuote = matchesNow(previewData) ?? matchesNow(lastQuote.current);

	// Only a successful quote for this plan lets Pay be pressed. A quote kept
	// on screen while a new address is priced is not current.
	const previewIsCurrent =
		matchesNow(preview.data?.data?.data ?? undefined) !== undefined &&
		!preview.isPlaceholderData;
	const checkout = useCreateCheckoutSessionMutation();

	function switchInterval(interval: Interval) {
		const target = siblings.find((candidate) => candidate.interval === interval);
		if (!target || target.id === plan?.id) return;
		// A different cycle is a different checkout: drop any attempt marker.
		goToCheckout({ plan: target.id }, { replace: true });
	}

	if (isPlansLoading) {
		return <Skeleton className="m-11 h-[420px] w-full max-w-[960px]" />;
	}

	if (access === "view-only") {
		return (
			<CheckoutNotice
				title="You don't have permission to change billing."
				actionLabel="Back to Billing"
				onAction={goToOverview}
			/>
		);
	}

	if (
		subscription?.status === "active" &&
		plans.find((p) => p.id === subscription.plan_id)?.price
	) {
		return (
			<CheckoutNotice
				title="Your workspace already has an active plan. Use Upgrade or Downgrade instead."
				actionLabel="Choose a plan"
				onAction={goToChoosePlan}
			/>
		);
	}

	if (!plan || !purchasable) {
		return (
			<CheckoutNotice
				title="Not available yet"
				description="This plan can't be purchased right now."
				actionLabel="Choose a plan"
				onAction={goToChoosePlan}
			/>
		);
	}

	return (
		<div className="flex flex-col gap-5 px-[44px] py-6">
			<Button
				variant="ghost"
				className="w-fit border border-gray-200 text-gray-800 text-[12px]"
				leftIcon="arrow-left"
				onClick={goToChoosePlan}
			>
				Back
			</Button>
			<div className="flex w-full flex-wrap items-center justify-between gap-4">
				<PageHeader
					title={`Subscribe to ${plan.name}`}
					description="Review your order, then continue to secure Stripe checkout."
				/>
				<div className="grid w-[320px] grid-cols-2 rounded-full border border-gray-200 bg-gray-50 p-1">
					{(["monthly", "annually"] as const).map((interval) => (
						<Button
							key={interval}
							variant={plan.interval === interval ? "primary-shade" : "ghost"}
							className="w-full rounded-full text-[13px]"
							disabled={!siblings.some((candidate) => candidate.interval === interval)}
							onClick={() => switchInterval(interval)}
						>
							{interval === "monthly" ? "Monthly" : "Yearly"}
							{interval === "annually" && (
								<Badge variant="success" className="h-[22px] rounded-full text-xs">
									20% OFF
								</Badge>
							)}
						</Button>
					))}
				</div>
			</div>
			<div className="grid w-full max-w-[960px] gap-6 lg:grid-cols-[1fr_360px]">
				<div className="flex flex-col gap-3 rounded-lg border border-gray-200 p-5">
					<p className="text-gray-600 text-sm">
						Payment details are collected securely by Stripe.
					</p>
					<Button
						className="w-full"
						disabled={!anyQuote || !previewIsCurrent || checkout.isPending}
						isPending={checkout.isPending}
						showLoading
						onClick={() => checkout.mutate({ plan_id: plan.id })}
					>
						Continue to Stripe checkout
					</Button>
				</div>
				<CheckoutOrderSummary
					plan={plan}
					preview={summaryQuote}
					addressComplete
					isLoading={!summaryQuote && !preview.isError}
					errorMessage={
						preview.isError && !summaryQuote
							? checkoutErrorMessage(preview.error)
							: null
					}
				/>
			</div>
		</div>
	);
}
