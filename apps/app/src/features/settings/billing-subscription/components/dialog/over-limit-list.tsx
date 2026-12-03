import { Icon, Typography } from "@package/ui";
import { Link, useParams } from "@tanstack/react-router";
import {
	asFreezableLimitKey,
	FREEZABLE_LIMIT_COPY,
	FREEZABLE_LIMIT_ROUTE,
	overBy,
	overLimitLabel,
} from "../../helpers/over-limit";
import type { OverLimitEntry } from "../../types/over-limit.types";

interface OverLimitListProps {
	entries: OverLimitEntry[];
	planName: string;
	/** Called when a removal link is followed (closes the dialog). */
	onNavigate: () => void;
}

/**
 * The downgrade pre-check (P4): each counted limit the workspace is over on
 * the target plan, used vs allowed, with a link to where those items are
 * removed. The downgrade stays disabled until the list is empty.
 */
export function OverLimitList({
	entries,
	planName,
	onNavigate,
}: OverLimitListProps) {
	const { organization } = useParams({ strict: false });

	return (
		<div
			role="alert"
			className="flex flex-col gap-3 rounded-[6px] border border-alert-100 bg-alert-25 px-4 py-3"
		>
			<div className="flex items-start gap-2">
				<Icon name="alert" size={16} className="mt-0.5 text-alert-500" />
				<Typography.T4 className="text-alert-600">
					Your usage is over {planName}'s limits. Remove these items before you
					downgrade.
				</Typography.T4>
			</div>
			<ul className="flex flex-col gap-2">
				{entries.map((entry) => {
					const key = asFreezableLimitKey(entry.key);
					return (
						<li key={entry.key} className="flex items-center justify-between gap-3">
							<div className="flex flex-col">
								<Typography.T4 weight="medium" className="text-gray-950">
									{overLimitLabel(entry.key)}
								</Typography.T4>
								<Typography.T5 className="text-gray-600">
									{entry.used.toLocaleString("en-US")} used of{" "}
									{entry.limit.toLocaleString("en-US")} allowed. Remove{" "}
									{overBy(entry).toLocaleString("en-US")}.
								</Typography.T5>
							</div>
							{key && organization && (
								<Link
									to={FREEZABLE_LIMIT_ROUTE[key]}
									params={{ organization }}
									onClick={onNavigate}
									className="typo-t5 shrink-0 font-medium text-primary-600 hover:underline"
								>
									Remove {FREEZABLE_LIMIT_COPY[key].items}
								</Link>
							)}
						</li>
					);
				})}
			</ul>
		</div>
	);
}
