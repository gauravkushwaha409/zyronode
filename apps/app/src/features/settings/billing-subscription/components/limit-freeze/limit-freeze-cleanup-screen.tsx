import { Button, Icon, Typography } from "@package/ui";
import { freezeOverEntries } from "../../helpers/over-limit";
import { useBillingNavigation } from "../../hooks/custom/use-billing-navigation";
import type { LimitFreezeGate } from "../../hooks/custom/use-limit-freeze-gate";
import { CleanupSection } from "./cleanup-section";

/**
 * The Owner's screen while the workspace is frozen over a plan limit (P4):
 * each limit over, with used vs allowed and the items to pick for removal,
 * or Upgrade plan. The freeze lifts on the server as soon as usage fits;
 * the current organisation then reports no freeze and the workspace opens.
 */
export function LimitFreezeCleanupScreen({ gate }: { gate: LimitFreezeGate }) {
	const { goToChoosePlan, goToOverview } = useBillingNavigation();
	const entries = gate.freeze ? freezeOverEntries(gate.freeze) : [];
	const afterTrialEnd = gate.freeze?.after_trial_end === true;

	return (
		<div className="h-full w-full overflow-y-auto">
			<div className="mx-auto flex max-w-3xl flex-col gap-6 px-6 py-8">
				<div className="flex flex-col gap-2">
					<div className="flex items-center gap-2">
						<Icon name="lock" size={20} className="text-alert-500" />
						<Typography.H5 weight="semibold" className="text-gray-950">
							Your workspace is paused
						</Typography.H5>
					</div>
					<Typography.T3 className="text-gray-500">
						{afterTrialEnd
							? `Your free trial ended and ${gate.organizationName ?? "this workspace"} moved to the Free plan, but it is over the Free plan's limits, so your team can't use it until you remove items or upgrade.`
							: `${gate.organizationName ?? "This workspace"} is over its plan's limits, so your team can't use it until you remove items or upgrade.`}{" "}
						Visitors can still chat on your website and AI keeps answering. Nothing is
						deleted unless you choose it.
					</Typography.T3>
				</div>

				<div className="flex flex-wrap items-center gap-3">
					<Button type="button" className="w-fit" onClick={goToChoosePlan}>
						Upgrade plan
					</Button>
					<Button
						type="button"
						variant="secondary"
						className="w-fit"
						onClick={goToOverview}
					>
						Billing
					</Button>
				</div>

				{entries.length > 0 ? (
					<div className="flex flex-col gap-4">
						<Typography.T2 weight="medium" className="text-gray-950">
							Choose what to remove
						</Typography.T2>
						{entries.map((entry) => (
							<CleanupSection key={entry.key} entry={entry} />
						))}
					</div>
				) : (
					<div className="flex flex-col items-start gap-3 rounded-lg border border-gray-200 p-5">
						<Typography.T4 className="text-gray-500">
							We could not load what is over the limit.
						</Typography.T4>
						<Button
							type="button"
							variant="secondary"
							className="w-fit"
							onClick={() => window.location.reload()}
						>
							Reload
						</Button>
					</div>
				)}
			</div>
		</div>
	);
}
