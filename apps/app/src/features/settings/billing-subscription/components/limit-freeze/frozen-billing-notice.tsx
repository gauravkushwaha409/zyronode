import { Typography } from "@package/ui";
import { Link } from "@tanstack/react-router";

/**
 * Above the billing pages, which stay open to the Owner of a frozen
 * workspace (P4): a way back to the cleanup screen.
 */
export function FrozenBillingNotice({
	organizationUuid,
}: {
	organizationUuid: string;
}) {
	return (
		<div className="flex items-center justify-between gap-3 border-b border-alert-100 bg-alert-25 px-5 py-2.5">
			<Typography.T4 className="text-alert-600">
				This workspace is paused until usage fits your plan.
			</Typography.T4>
			<Link
				to="/$organization/inbox"
				params={{ organization: organizationUuid }}
				className="typo-t4 font-medium text-primary-600 hover:underline"
			>
				Choose what to remove
			</Link>
		</div>
	);
}
