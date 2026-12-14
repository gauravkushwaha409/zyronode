import { Button, DialogWrapper, Icon, Skeleton, Typography } from "@package/ui";
import { useState } from "react";
import { intervalSuffix } from "../../helpers/billing-interval";
import { describeDowngradeChanges } from "../../helpers/downgrade-changes";
import { requiresDeletionAcknowledgement } from "../../helpers/downgrade-deletion";
import {
	downgradeOverEntries,
	downgradeOverLimitFromError,
} from "../../helpers/over-limit";
import { STORAGE_USAGE_KEY } from "../../helpers/storage-usage";
import { useDowngradeReviewDialog } from "../../hooks/dialog/use-subscription-dialog";
import { useScheduleDowngradeMutation } from "../../hooks/mutation/use-schedule-downgrade.mutation";
import { useCurrentSubscription } from "../../hooks/query/use-current-subscription.query";
import { useDowngradePreview } from "../../hooks/query/use-downgrade-preview.query";
import { useListWorkspacePlans } from "../../hooks/query/use-list-workspace-plans.query";
import { useUsage } from "../../hooks/query/use-usage.query";
import type { BillingPlan } from "../../types/plan.types";
import { formatPlanPrice } from "../choose-plan/plan-card";
import {
	DowngradeDeletionWarning,
	DowngradeMoveNotice,
} from "./downgrade-deletion-warning";
import { OverLimitList } from "./over-limit-list";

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

function formatDate(value: string | null) {
	if (!value) return null;
	return new Date(value).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric",
	});
}

export function DowngradeReviewDialog() {
	const { close, selectedPlanId } = useDowngradeReviewDialog();
	const preview = useDowngradePreview(selectedPlanId ?? null);
	const scheduleDowngrade = useScheduleDowngradeMutation();
	const usage = useUsage({ enabled: !!selectedPlanId });
	// One acknowledgement per opening: closing the dialog forgets it.
	const [acknowledged, setAcknowledged] = useState(false);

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
	const effectiveAt = formatDate(previewData?.effective_at ?? null);
	const storageUsed = usage.data?.data?.data?.rows.find(
		(row) => row.key === STORAGE_USAGE_KEY,
	)?.used;
	const downgradeChanges = describeDowngradeChanges(selectedPlan, storageUsed);
	const deletionImpact = previewData?.deletion_impact ?? null;
	const needsAcknowledgement = requiresDeletionAcknowledgement(
		selectedPlan.slug,
		deletionImpact,
	);
	// The preview's live over list, or the 422's when usage grew since (a
	// race): either way the downgrade waits until everything fits.
	const overEntries =
		downgradeOverLimitFromError(scheduleDowngrade.error) ??
		downgradeOverEntries(previewData?.over_limit_features);
	const isOverLimit = overEntries.length > 0;
	const closeDialog = () => {
		setAcknowledged(false);
		scheduleDowngrade.reset();
		close();
	};

	if (preview.isLoading) {
		return (
			<DialogWrapper
				dialogHeaderProps={{
					className: "border-b border-b-gray-200",
				}}
				open
				onOpenChange={closeDialog}
				title="Schedule downgrade"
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
			onOpenChange={closeDialog}
			title="Schedule downgrade"
			size="sm"
			dialogContentProps={{
				className: "w-full h-full",
				position: "right-bottom",
			}}
			footer={
				<div className="grid grid-cols-2 gap-3  pb-5 ">
					<Button variant="secondary" onClick={closeDialog}>
						Keep Current Plan
					</Button>
					<Button
						variant="alert"
						disabled={
							!previewData || isOverLimit || (needsAcknowledgement && !acknowledged)
						}
						isPending={scheduleDowngrade.isPending}
						onClick={() => {
							scheduleDowngrade.mutate(
								{
									plan_id: selectedPlan.id,
									...(needsAcknowledgement ? { acknowledged_data_deletion: true } : {}),
								},
								{ onSuccess: () => closeDialog() },
							);
						}}
					>
						Schedule Downgrade
					</Button>
				</div>
			}
		>
			<div className="flex flex-col gap-6 px-5 py-4">
				<Typography.T4 className="text-gray-400">
					Downgrades take effect at the end of the billing period. No charge is made
					today.
					{effectiveAt
						? ` You can cancel the scheduled downgrade any time before ${effectiveAt}.`
						: ""}
				</Typography.T4>

				{/* Current Plan */}
				<div className="flex gap-3.5 flex-col w-full">
					<PlanCard
						planName={"Current Plan"}
						price={currentPlan.price}
						currency={currentPlan.currency}
						interval={currentPlan.interval}
						badgeText={currentPlan.name}
						dateLabel={effectiveAt ? `Active until ${effectiveAt}` : null}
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
						planName="Schedule Downgrade to"
						price={selectedPlan.price}
						currency={selectedPlan.currency}
						interval={selectedPlan.interval}
						badgeText={selectedPlan.name}
						dateLabel={effectiveAt ? `From ${effectiveAt}` : null}
					/>
				</div>

				{isOverLimit && (
					<OverLimitList
						entries={overEntries}
						planName={selectedPlan.name}
						onNavigate={closeDialog}
					/>
				)}

				{deletionImpact && needsAcknowledgement && (
					<DowngradeDeletionWarning
						impact={deletionImpact}
						effectiveAt={effectiveAt}
						acknowledged={acknowledged}
						onAcknowledgedChange={setAcknowledged}
					/>
				)}
				{deletionImpact && !needsAcknowledgement && (
					<DowngradeMoveNotice impact={deletionImpact} />
				)}

				<div className="border-t border-gray-200" />

				{/* What changes on downgrade */}
				<div className="flex flex-col gap-5">
					<Typography.T3 className="text-gray-950 font-medium">
						What changes on downgrade
					</Typography.T3>
					{downgradeChanges.length > 0 ? (
						<div className="flex flex-col gap-4">
							{downgradeChanges.map((change) => (
								<div key={change.key} className="flex items-center gap-4">
									<span className="flex size-[26px] shrink-0 items-center justify-center rounded-full bg-alert-25 text-alert-500">
										<Icon name="tick" size={16} />
									</span>
									<Typography.T3 className="text-gray-950 font-medium">
										{change.text}
									</Typography.T3>
								</div>
							))}
						</div>
					) : isOverLimit ? null : (
						<Typography.T4 className="text-gray-500">
							Your current usage is within {selectedPlan.name}'s limits — nothing will
							be restricted.
						</Typography.T4>
					)}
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
	/** "Active until …" on the current plan, "From …" on the new one. */
	dateLabel?: string | null;
}
function PlanCard({
	planName,
	price,
	currency,
	interval,
	badgeText,
	dateLabel,
}: PlanCardProps) {
	return (
		<div className="rounded-lg border border-primary-200 bg-primary-50 px-4 py-3">
			<div className="flex items-center justify-between">
				<Typography.T4 className="text-gray-500">{planName}</Typography.T4>

				<div className="flex items-baseline">
					<Typography.H4 weight="semibold" className="text-primary-600">
						{formatPlanPrice(price, currency)}
					</Typography.H4>
					<Typography.T5 className="text-gray-500">
						{intervalSuffix(interval)}
					</Typography.T5>
				</div>
			</div>
			<div className="flex items-center justify-between mt-1">
				<PlanBadge name={badgeText || planName} />
				{dateLabel && (
					<Typography.T5 className="font-medium text-gray-950">
						{dateLabel}
					</Typography.T5>
				)}
			</div>
		</div>
	);
}
