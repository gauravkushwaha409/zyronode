import { Button, Icon, Typography } from "@package/ui";
import { useNavigate } from "@tanstack/react-router";
import type { LimitFreezeGate } from "../../hooks/custom/use-limit-freeze-gate";

/**
 * What every member but the Owner sees while the workspace is frozen over
 * a plan limit (P4). The server refuses their requests, so they can only
 * switch workspace or reload once the Owner has cleaned up.
 */
export function LimitFreezeMemberScreen({ gate }: { gate: LimitFreezeGate }) {
	const navigate = useNavigate();
	return (
		<div className="flex h-full w-full flex-col items-center justify-center gap-6 px-6 text-center">
			<Icon name="lock" size={40} className="text-gray-400" />
			<div className="flex max-w-sm flex-col gap-2">
				<Typography.H5 weight="semibold" className="text-gray-950">
					This workspace is paused
				</Typography.H5>
				<Typography.T3 className="text-gray-500">
					{gate.organizationName ? (
						<strong className="font-medium text-gray-950">
							{gate.organizationName}
						</strong>
					) : (
						"This workspace"
					)}{" "}
					{gate.freeze?.after_trial_end
						? " is over the Free plan's limits now that its free trial has ended. Contact your workspace Owner to remove items or purchase a plan."
						: " is over its plan's limits. Contact your workspace Owner to remove items or upgrade the plan."}{" "}
					Visitors can still chat on your website.
				</Typography.T3>
			</div>
			<div className="flex items-center gap-3">
				<Button
					type="button"
					className="w-fit"
					onClick={() => window.location.reload()}
				>
					Reload
				</Button>
				<Button
					type="button"
					variant="secondary"
					onClick={() => navigate({ to: "/select-organization" })}
				>
					Switch workspace
				</Button>
			</div>
		</div>
	);
}
