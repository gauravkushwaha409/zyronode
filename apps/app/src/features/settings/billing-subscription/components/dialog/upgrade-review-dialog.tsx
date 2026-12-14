import { Button, DialogWrapper, Icon, Skeleton, Typography } from "@package/ui";
import { intervalSuffix } from "../../helpers/billing-interval";
import {
	CHECKOUT_ERROR_CODE,
	checkoutErrorMessage,
	getErrorCode,
} from "../../helpers/checkout-errors";
import { useBillingNavigation } from "../../hooks/custom/use-billing-navigation";
import { usePlanChangeFlow } from "../../hooks/custom/use-plan-change-flow";
import { useUpgradeReviewDialog } from "../../hooks/dialog/use-subscription-dialog";
import { useUpgradeSubscriptionMutation } from "../../hooks/mutation/use-upgrade-subscription.mutation";
import { useCurrentSubscription } from "../../hooks/query/use-current-subscription.query";
import { useListWorkspacePlans } from "../../hooks/query/use-list-workspace-plans.query";
import { useUpgradePreview } from "../../hooks/query/use-upgrade-preview.query";
import type { BillingPlan } from "../../types/plan.types";
import { formatPlanPrice } from "../choose-plan/plan-card";

function PlanBadge({ name }: { name: string }) {
	return (
		<div className="flex items-center gap-1 rounded-[3px] border border-gray-200 bg-white-base px-1.5 py-0.5">
			<span className="size-1 rounded-full bg-primary-600" />
			<Typography.T6 weight="medium" className="text-gray-700">
				{name}
			</Typography.T6>
		</div>
	);
}

function ChargeRow({
	label,
	value,
	currency,
	bold = false,
	credit = false,
}: {
	label: string;
	/** In cents. */
	value: number;
	currency: string;
	bold?: boolean;
	/** Shown with a minus sign: it lowers what is charged today. */
	credit?: boolean;
}) {
	return (
		<div className="flex items-center justify-between">
			<Typography.T4
				className={bold ? "font-medium text-gray-600" : "text-gray-500"}
			>
				{label}
			</Typography.T4>
			<Typography.T4
				className={
					bold ? "font-semibold text-gray-950" : "font-medium text-gray-800"
				}
			>
				{credit ? "−" : ""}
				{new Intl.NumberFormat("en-US", {
					style: "currency",
					currency: currency.toUpperCase(),
				}).format(value / 100)}
			</Typography.T4>
		</div>
	);
}

export function UpgradeReviewDialog() {
	const { close, selectedPlanId } = useUpgradeReviewDialog();
	const preview = useUpgradePreview(selectedPlanId ?? null);
	const upgradeMutation = useUpgradeSubscriptionMutation();
	const { goToOverview } = useBillingNavigation();
	const flow = usePlanChangeFlow({
		onDone: (applied) => {
			close();
			// The new plan shows on the Overview tab (CI-705).
			if (applied) goToOverview();
		},
		successMessage: "Subscription upgraded successfully",
	});

	if (!selectedPlanId) return null;

	const { data: plansResponse } = useListWorkspacePlans();
	const plans = plansResponse?.data?.data ?? [];
	const { data: subscriptionResponse } = useCurrentSubscription();
	const subscription = subscriptionResponse?.data?.data ?? null;

	const selectedPlan = plans.find((p) => p.id === selectedPlanId) ?? null;
	const currentPlan = subscription
		? (plans.find((p) => p.id === subscription.plan_id) ?? null)
		: null;

	if (!selectedPlan || !currentPlan) return null;

	const previewData = preview.data?.data?.data;
	const newPlanCents = Math.round(selectedPlan.price * 100);
	const previewErrorBody = preview.error?.response?.data;
	const isIntervalMismatch =
		previewErrorBody?.errors?.reason === "billing_interval_mismatch";
	const isBusy = upgradeMutation.isPending || flow.isBusy;
	const declined =
		getErrorCode(upgradeMutation.error) ===
		CHECKOUT_ERROR_CODE.PLAN_CHANGE_PAYMENT_DECLINED;
	const inlineError =
		flow.error ?? (declined ? checkoutErrorMessage(upgradeMutation.error) : null);

	if (preview.isLoading) {
		return (
			<DialogWrapper
				dialogHeaderProps={{
					className: "border-b border-b-gray-200",
				}}
				open
				onOpenChange={() => close()}
				title="Review your upgrade"
				size="sm"
				dialogContentProps={{
					className: "w-full h-full",
					position: "right-bottom",
				}}
			>
				<div className="flex items-center justify-center p-8">
					<Skeleton className="h-6 w-32" />
				</div>
			</DialogWrapper>
		);
	}

	return (
		<DialogWrapper
			dialogHeaderProps={{
				className: "border-b border-b-gray-200",
			}}
			open
			onOpenChange={() => close()}
			title="Review your upgrade"
			size="sm"
			dialogContentProps={{
				className: "w-full h-full",
				position: "right-bottom",
			}}
			footer={
				<div className="grid grid-cols-2 gap-3 px-5 pb-5 ">
					<Button variant="secondary" disabled={isBusy} onClick={() => close()}>
						Back
					</Button>
					<Button
						variant="alert"
						disabled={!previewData || isIntervalMismatch}
						isPending={isBusy}
						onClick={() => {
							flow.setError(null);
							upgradeMutation.mutate(
								{ plan_id: selectedPlan.id },
								{
									onSuccess: (response) => flow.handleResult(response.data.data),
								},
							);
						}}
					>
						Checkout
					</Button>
				</div>
			}
		>
			<div className="flex flex-col gap-6 px-5 py-4">
				<Typography.T4 className="text-gray-400">
					Upgrades take effect immediately — new limits are available as soon as
					payment succeeds.
				</Typography.T4>

				{/* Current Plan */}
				<div className="flex gap-3.5 flex-col w-full">
					<PlanCard
						planName={"Current Plan"}
						price={currentPlan.price}
						currency={currentPlan.currency}
						interval={currentPlan.interval}
						badgeText={currentPlan.name}
					/>

					{/* Arrow */}
					<div className="flex items-center justify-center">
						<Icon
							name="long-arrow-right"
							className="h-4 w-4 text-gray-400 rotate-90"
						/>
					</div>

					{/* New Plan */}
					<PlanCard
						planName={"New Plan"}
						price={selectedPlan.price}
						currency={selectedPlan.currency}
						interval={selectedPlan.interval}
						badgeText={selectedPlan.name}
					/>
				</div>

				{/* Charges */}
				{previewData ? (
					<div className="flex flex-col gap-3 border-t border-gray-200 pt-6">
						{/* The preview has no line items: the new plan's full price,
                    less what proration takes off, is the charge before tax. */}
						<ChargeRow
							label="Prorated adjustment"
							value={Math.abs(newPlanCents - previewData.amount_due)}
							currency={previewData.currency}
							credit={newPlanCents >= previewData.amount_due}
						/>
						<ChargeRow
							label="New Plan Charges"
							value={newPlanCents}
							currency={previewData.currency}
						/>
						{previewData.tax_amount !== null && (
							<ChargeRow
								label="Tax"
								value={previewData.tax_amount}
								currency={previewData.currency}
							/>
						)}
						<ChargeRow
							label="Total Charges"
							value={previewData.total}
							currency={previewData.currency}
							bold
						/>
					</div>
				) : isIntervalMismatch ? (
					<div className="space-y-1">
						<Typography.T4 className="text-alert-500">
							{previewErrorBody?.error}
						</Typography.T4>
						<Typography.T5 className="text-gray-500">
							Switch your billing cycle first (currently{" "}
							{previewErrorBody?.errors?.current_interval}, {selectedPlan.name} is{" "}
							{previewErrorBody?.errors?.target_interval}), then upgrade.
						</Typography.T5>
					</div>
				) : previewErrorBody?.error ? (
					<Typography.T4 className="text-alert-500">
						{previewErrorBody.error}
					</Typography.T4>
				) : (
					<Typography.T4 className="text-alert-500">
						Couldn't load the charge preview. Try closing and reopening this dialog.
					</Typography.T4>
				)}

				{inlineError && (
					<Typography.T4 role="alert" className="text-alert-500">
						{inlineError}
					</Typography.T4>
				)}

				{/* Stripe note */}
				<div className="flex items-start gap-2">
					<Icon name="more" size={14} className="mt-0.5 text-gray-500" />
					<Typography.T5 className="text-gray-500 italic">
						Stripe calculates the final amount at checkout.
					</Typography.T5>
				</div>
			</div>
		</DialogWrapper>
	);
}

interface PlanCardProps {
	planName: string;
	price: number;
	currency: string;
	interval: BillingPlan["interval"];
	badgeText?: string;
}
function PlanCard({
	planName,
	price,
	currency,
	interval,
	badgeText,
}: PlanCardProps) {
	return (
		<div className="rounded-lg border border-primary-200 bg-primary-50 px-4 py-3">
			<div className="flex items-center justify-between">
				<Typography.T4 className="text-gray-500">{planName}</Typography.T4>
				<PlanBadge name={badgeText || planName} />
			</div>
			<div className="flex items-baseline">
				<Typography.H4 weight="semibold" className="text-primary-600">
					{formatPlanPrice(price, currency)}
				</Typography.H4>
				<Typography.T5 className="text-gray-500">
					{intervalSuffix(interval)}
				</Typography.T5>
			</div>
		</div>
	);
}
