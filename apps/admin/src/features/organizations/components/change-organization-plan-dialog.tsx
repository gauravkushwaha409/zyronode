import { Button, DialogWrapper, SelectWrapper, toast } from "@package/ui";
import { useState } from "react";
import type { AdminPlan } from "@/features/plans/types";
import { useUpdateOrganizationPlanMutation } from "../hooks/use-update-organization-plan";
import type { AdminOrganization } from "../types";

export function ChangeOrganizationPlanDialog({
	organization,
	plans,
	onClose,
}: {
	organization: AdminOrganization.Row;
	plans: AdminPlan[];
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
				Plan
				<SelectWrapper
					value={selectedPlanId}
					onValueChange={setSelectedPlanId}
					placeholder="Select a plan"
					options={plans
						.filter((plan) => plan.isActive)
						.map((plan) => ({ value: plan.id, label: plan.name }))}
					selectTriggerProps={{ className: "w-full" }}
				/>
			</div>
		</DialogWrapper>
	);
}
