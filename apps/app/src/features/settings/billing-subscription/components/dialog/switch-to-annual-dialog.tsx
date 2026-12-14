import { Button, DialogWrapper, Icon, Skeleton, Typography } from "@package/ui";
import {
	CHECKOUT_ERROR_CODE,
	checkoutErrorMessage,
	getErrorCode,
} from "../../helpers/checkout-errors";
import { downgradeOverLimitFromError } from "../../helpers/over-limit";
import { usePlanChangeFlow } from "../../hooks/custom/use-plan-change-flow";
import { useSwitchToAnnualDialog } from "../../hooks/dialog/use-subscription-dialog";
import { useSwitchCycleToAnnualMutation } from "../../hooks/mutation/use-switch-cycle-to-annual.mutation";
import { useCurrentSubscription } from "../../hooks/query/use-current-subscription.query";
import { useListWorkspacePlans } from "../../hooks/query/use-list-workspace-plans.query";
import { useSwitchToAnnualPreview } from "../../hooks/query/use-switch-to-annual-preview.query";
import { OverLimitList } from "./over-limit-list";

function formatPrice(price: number, currency: string) {
	return new Intl.NumberFormat("en-US", {
		style: "currency",
		currency: currency.toUpperCase(),
	}).format(price / 100);
}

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

export function SwitchToAnnualDialog() {
	const { close, planSlug } = useSwitchToAnnualDialog();
	const preview = useSwitchToAnnualPreview(planSlug ?? null);
	const switchToAnnual = useSwitchCycleToAnnualMutation();
	const flow = usePlanChangeFlow({
		onDone: close,
		successMessage: "Switched to annual billing",
	});

	if (!planSlug) return null;

	const { data: plansResponse } = useListWorkspacePlans();
	const plans = plansResponse?.data?.data ?? [];
	const { data: subscriptionResponse } = useCurrentSubscription();
	const subscription = subscriptionResponse?.data?.data ?? null;

	const targetPlan = plans.find((p) => p.slug === planSlug) ?? null;
	const currentPlan = subscription
		? (plans.find((p) => p.id === subscription.plan_id) ?? null)
		: null;

	if (!targetPlan || !currentPlan) return null;

	const isBusy = switchToAnnual.isPending || flow.isBusy;
	const declined =
		getErrorCode(switchToAnnual.error) ===
		CHECKOUT_ERROR_CODE.PLAN_CHANGE_PAYMENT_DECLINED;
	const inlineError =
		flow.error ?? (declined ? checkoutErrorMessage(switchToAnnual.error) : null);
	// A switch onto a plan the workspace is over is refused with the same
	// list as a downgrade (P4): shown here, and the switch waits until it fits.
	const overEntries = downgradeOverLimitFromError(switchToAnnual.error) ?? [];

	function handleOpenChange(open: boolean) {
		// Closing mid-check would orphan the bank's challenge.
		if (open || isBusy) return;
		switchToAnnual.reset();
		flow.setError(null);
		close();
	}

	const previewData = preview.data?.data?.data;

	return (
		<DialogWrapper
			dialogHeaderProps={{ className: "border-b border-b-gray-200" }}
			open
			onOpenChange={handleOpenChange}
			title="Switch to annual billing"
			size="sm"
			footer={
				<div className="grid grid-cols-2 gap-3 px-5 pb-5">
					<Button
						variant="secondary"
						disabled={isBusy}
						onClick={() => handleOpenChange(false)}
					>
						Not now
					</Button>
					<Button
						variant="alert"
						disabled={!previewData || overEntries.length > 0}
						isPending={isBusy}
						onClick={() => {
							flow.setError(null);
							switchToAnnual.mutate(
								{ plan_id: targetPlan.slug },
								{
									onSuccess: (response) => flow.handleResult(response.data.data),
								},
							);
						}}
					>
						Confirm Switch
					</Button>
				</div>
			}
		>
			<div className="flex flex-col gap-6 px-5 py-4">
				{overEntries.length > 0 && (
					<OverLimitList
						entries={overEntries}
						planName={targetPlan.name}
						onNavigate={() => handleOpenChange(false)}
					/>
				)}
				<Typography.T4 className="text-gray-400">
					Switching to annual takes effect immediately -- Stripe charges the prorated
					difference for the remainder of your current period right away.
				</Typography.T4>

				<div className="flex gap-3.5 flex-col w-full">
					<div className="rounded-lg border border-primary-200 bg-primary-50 px-4 py-3">
						<div className="flex items-center justify-between">
							<Typography.T4 className="text-gray-500">
								Current (Monthly)
							</Typography.T4>
							<PlanBadge name={currentPlan.name} />
						</div>
						<div className="flex items-baseline">
							<Typography.H4 weight="semibold" className="text-primary-600">
								{formatPrice(currentPlan.price, currentPlan.currency)}
							</Typography.H4>
							<Typography.T5 className="text-gray-500">/month</Typography.T5>
						</div>
					</div>

					<div className="flex items-center justify-center">
						<Icon
							name="long-arrow-right"
							className="h-4 w-4 text-gray-400 rotate-90"
						/>
					</div>

					<div className="rounded-lg border border-primary-200 bg-primary-50 px-4 py-3">
						<div className="flex items-center justify-between">
							<Typography.T4 className="text-gray-500">New (Annual)</Typography.T4>
							<PlanBadge name={targetPlan.name} />
						</div>
						<div className="flex items-baseline">
							<Typography.H4 weight="semibold" className="text-primary-600">
								{formatPrice(targetPlan.price, targetPlan.currency)}
							</Typography.H4>
							<Typography.T5 className="text-gray-500">/year</Typography.T5>
						</div>
					</div>
				</div>

				{preview.isError && (
					<div className="flex flex-col items-start gap-2">
						<Typography.T4 role="alert" className="text-alert-500">
							Couldn't load the switch preview, so we can't confirm the change.
						</Typography.T4>
						<Button variant="secondary" onClick={() => preview.refetch()}>
							Retry
						</Button>
					</div>
				)}
				{preview.isLoading && <Skeleton className="h-6 w-full" />}

				{previewData && (
					<div className="flex items-center justify-between">
						<Typography.T4 className="font-medium text-gray-600">
							Total due today
						</Typography.T4>
						<Typography.T4 className="font-semibold text-gray-950">
							{formatPrice(previewData.total / 100, previewData.currency)}
						</Typography.T4>
					</div>
				)}

				{inlineError && (
					<Typography.T4 role="alert" className="text-alert-500">
						{inlineError}
					</Typography.T4>
				)}

				<div className="flex items-start gap-2">
					<Icon name="more" size={14} className="mt-0.5 text-gray-500" />
					<Typography.T5 className="text-gray-500 italic">
						Stripe calculates the exact prorated amount at checkout.
					</Typography.T5>
				</div>
			</div>
		</DialogWrapper>
	);
}
