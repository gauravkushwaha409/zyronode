import { Button, DialogWrapper, SelectWrapper, toast } from "@package/ui";
import { useState } from "react";
import type { Subscription } from "@/features/plans/types/subscription.types";
import { useUpdateOrganizationPlanMutation } from "../hooks/use-update-organization-plan";
import type { AdminOrganization } from "../types";

export function ChangeOrganizationPlanDialog({
	organization,
	subscriptions,
	onClose,
}: {
	organization: AdminOrganization.Row;
	subscriptions: Subscription[];
	onClose: () => void;
}) {
	const [selectedPlanId, setSelectedPlanId] = useState(
		organization.plan?.id ?? "none",
	);
	const updatePlan = useUpdateOrganizationPlanMutation(organization.id);

	function savePlan() {
		updatePlan.mutate(
			{ planId: selectedPlanId === "none" ? null : selectedPlanId },
			{
				onSuccess: () => {
					toast.success("Organization plan updated successfully");
					onClose();
				},
				onError: () => toast.error("Unable to update organization plan"),
			},
		);
	}

	return (
		<DialogWrapper
			open
			onOpenChange={(open) => !open && onClose()}
			title="Change organization plan"
			description={`Choose the plan for ${organization.name}.`}
			footer={
				<div className="flex justify-end gap-2">
					<Button variant="secondary" size="sm" onClick={onClose}>
						Cancel
					</Button>
					<Button size="sm" onClick={savePlan} isPending={updatePlan.isPending}>
						Save plan
					</Button>
				</div>
			}
		>
			<div className="flex flex-col gap-2 text-sm font-medium text-gray-700">
				Subscription
				<SelectWrapper
					value={selectedPlanId}
					onValueChange={setSelectedPlanId}
					placeholder="Select a subscription"
					options={subscriptions
						.filter((subscription) => subscription.isActive)
						.map((subscription) => ({
							value: subscription.id,
							label: subscription.name,
						}))}
					selectTriggerProps={{ className: "w-full" }}
				/>
			</div>
		</DialogWrapper>
	);
}
