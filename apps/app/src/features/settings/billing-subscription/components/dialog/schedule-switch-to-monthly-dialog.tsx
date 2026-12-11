import { Button, DialogWrapper, Icon, Skeleton, Typography } from "@package/ui";
import { formatDate } from "../../helpers/billing-dates";
import { downgradeOverLimitFromError } from "../../helpers/over-limit";
import { useScheduleSwitchToMonthlyDialog } from "../../hooks/dialog/use-subscription-dialog";
import { useScheduleCycleSwitchToMonthlyMutation } from "../../hooks/mutation/use-schedule-cycle-switch-to-monthly.mutation";
import { useCurrentSubscription } from "../../hooks/query/use-current-subscription.query";
import { useListBillingPlans } from "../../hooks/query/use-list-billing-plans.query";
import { useSwitchToMonthlyPreview } from "../../hooks/query/use-switch-to-monthly-preview.query";
import { OverLimitList } from "./over-limit-list";

function formatPrice(price: number, currency: string) {
	return new Intl.NumberFormat("en-US", {
		style: "currency",
		currency: currency.toUpperCase(),
	}).format(price / 100);
}

export function ScheduleSwitchToMonthlyDialog() {
	const { close, targetPlanSlug } = useScheduleSwitchToMonthlyDialog();
	const preview = useSwitchToMonthlyPreview(targetPlanSlug ?? null);
	const scheduleSwitch = useScheduleCycleSwitchToMonthlyMutation();
	const { data: subscriptionResponse } = useCurrentSubscription();

	if (!targetPlanSlug) return null;

	const { data: plansResponse } = useListBillingPlans();
	const plans = plansResponse?.data?.data ?? [];
	const subscription = subscriptionResponse?.data?.data ?? null;

	const targetPlan = plans.find((p) => p.slug === targetPlanSlug) ?? null;
	const currentPlan = subscription
		? (plans.find((p) => p.id === subscription.plan_id) ?? null)
		: null;

	if (!targetPlan || !currentPlan) return null;

	const previewData = preview.data?.data?.data;
	const effectiveIso =
		previewData?.effective_at ?? subscription?.current_period_end ?? null;
	const effectiveAt = formatDate(effectiveIso);
	const isBusy = scheduleSwitch.isPending;
	const overEntries = downgradeOverLimitFromError(scheduleSwitch.error) ?? [];

	function closeDialog() {
		scheduleSwitch.reset();
		close();
	}

	if (preview.isLoading) {
		return (
			<DialogWrapper
				open
				onOpenChange={closeDialog}
				title="Switch to monthly billing"
				size="sm"
			>
				<div className="flex items-center justify-center p-8">
					<Skeleton className="h-6 w-32" />
				</div>
			</DialogWrapper>
		);
	}

	return (
		<DialogWrapper
			dialogHeaderProps={{ className: "border-b border-b-gray-200" }}
			open
			onOpenChange={closeDialog}
			title="Switch to monthly billing"
			size="sm"
			footer={
				<div className="grid grid-cols-2 gap-3 px-5 pb-5">
					<Button variant="secondary" onClick={closeDialog}>
						Not now
					</Button>
					<Button
						variant="alert"
						disabled={!previewData || overEntries.length > 0}
						isPending={isBusy}
						onClick={() => {
							scheduleSwitch.mutate(
								{ plan_id: targetPlan.slug },
								{ onSuccess: () => closeDialog() },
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
						onNavigate={closeDialog}
					/>
				)}
				<Typography.T4 className="text-gray-400">
					{effectiveAt
						? `Your plan stays annual until ${effectiveAt} -- no charge today. Monthly billing starts at the end of your current annual period.`
						: "Your plan stays annual until the end of your current billing period -- no charge today."}
				</Typography.T4>

				<div className="flex gap-3.5 flex-col w-full">
					<div className="rounded-lg border border-primary-200 bg-primary-50 px-4 py-3">
						<div className="flex items-center justify-between">
							<Typography.T4 className="text-gray-500">Current (Annual)</Typography.T4>
						</div>
						<div className="flex items-baseline">
							<Typography.H4 weight="semibold" className="text-primary-600">
								{formatPrice(currentPlan.price, currentPlan.currency)}
							</Typography.H4>
							<Typography.T5 className="text-gray-500">/year</Typography.T5>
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
							<Typography.T4 className="text-gray-500">
								From {effectiveAt ?? "next period"} (Monthly)
							</Typography.T4>
						</div>
						<div className="flex items-baseline">
							<Typography.H4 weight="semibold" className="text-primary-600">
								{formatPrice(targetPlan.price, targetPlan.currency)}
							</Typography.H4>
							<Typography.T5 className="text-gray-500">/month</Typography.T5>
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
			</div>
		</DialogWrapper>
	);
}
