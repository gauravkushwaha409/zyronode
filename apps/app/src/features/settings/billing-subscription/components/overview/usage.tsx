import { ProgressFrame } from "@package/icons";
import { Button, Progress, Skeleton, Typography } from "@package/ui";
import { cn } from "@package/ui/lib/utils";
import { STORAGE_USAGE_KEY } from "../../helpers/storage-usage";
import {
	AI_ACTIONS_SLOT,
	USAGE_CARD_ROWS,
	type UsageBand,
	usageBand,
	usageRowDisplay,
} from "../../helpers/usage-rows";
import { useBillingAccess } from "../../hooks/custom/use-billing-access";
import { useBillingNavigation } from "../../hooks/custom/use-billing-navigation";
import { useCurrentSubscription } from "../../hooks/query/use-current-subscription.query";
import { useUsage } from "../../hooks/query/use-usage.query";
import type { UsageRow } from "../../types/usage.types";
import { AiActionsMeter } from "./ai-actions-meter";
import { StorageUsageRow } from "./storage-usage-row";
import { UpcomingInvoicePanel } from "./upcoming-invoice-panel";

/** The bar fill per band: the usual frame, amber from 80%, red at 100%. */
const BAR_CLASS: Record<UsageBand, string> = {
	normal:
		"**:data-[slot=progress-indicator]:bg-[url(/images/app/settings/progress-frame.svg)]",
	warning:
		"**:data-[slot=progress-indicator]:bg-none **:data-[slot=progress-indicator]:bg-warning-500",
	limit:
		"**:data-[slot=progress-indicator]:bg-none **:data-[slot=progress-indicator]:bg-alert-500",
};

const PERCENT_CLASS: Record<UsageBand, string | undefined> = {
	normal: undefined,
	warning: "text-warning-600",
	limit: "text-alert-600",
};

function UsageRowView({
	row,
	label,
	info = false,
}: {
	row: UsageRow;
	label: string;
	info?: boolean;
}) {
	const display = usageRowDisplay(row, info);
	const band = usageBand(row);

	return (
		<div className="flex flex-col gap-3">
			<div className="flex items-center justify-between gap-3">
				<Typography.T5 className="text-gray-500 font-medium">{label}</Typography.T5>
				<Typography.T6 weight="medium" className="text-gray-950 font-medium">
					{display.type === "text" ? (
						display.text
					) : (
						<>
							{display.used.toLocaleString("en-US")} /{" "}
							{display.limit.toLocaleString("en-US")}{" "}
							<span className={PERCENT_CLASS[band]}>({display.percent}%)</span>
						</>
					)}
				</Typography.T6>
			</div>
			{display.type === "bar" && (
				<div className={cn("relative w-full", row.over_limit && "h-2.75")}>
					{row.over_limit && (
						<ProgressFrame className="absolute inset-0 h-full w-full" />
					)}
					<Progress
						value={Math.min(display.percent, 100)}
						aria-label={`${label} used`}
						style={{
							backgroundRepeat: "no-repeat",
						}}
						className={cn("h-2.75 bg-gray-100", BAR_CLASS[band])}
					/>
				</div>
			)}
		</div>
	);
}

const USAGE_UNAVAILABLE_COPY =
	"Usage data is currently unavailable. Token usage and quota details cannot be verified at this time. Please refresh to try again.";

/** The usual rows with no figures, while the usage read has failed. */
function UnavailableRows() {
	return (
		<div className="flex flex-col gap-5">
			{USAGE_CARD_ROWS.map(({ key, label }) => (
				<div key={key} className="flex flex-col gap-3">
					<div className="flex items-center justify-between">
						<Typography.T5 className="text-gray-500 font-medium">
							{label}
						</Typography.T5>
						<Typography.T6 weight="medium" className="text-gray-950">
							-
						</Typography.T6>
					</div>
					<div className="h-2.75 w-full rounded-full bg-gray-100" />
				</div>
			))}
		</div>
	);
}

/**
 * One row per limit in the card's order, with the AI actions meter in its
 * slot. A key the server does not send has no row.
 */
function UsageRows({ rows, canView }: { rows: UsageRow[]; canView: boolean }) {
	return USAGE_CARD_ROWS.map(({ key, label, info }) => {
		if (key === AI_ACTIONS_SLOT) {
			return <AiActionsMeter key={key} enabled={canView} showManageLink />;
		}
		const row = rows.find((r) => r.key === key);
		if (!row) return null;
		if (key === STORAGE_USAGE_KEY) {
			return <StorageUsageRow key={key} row={row} />;
		}
		return (
			<UsageRowView key={key} row={row} label={label} info={info === true} />
		);
	});
}

export function Usage() {
	const { access, isLoading: accessLoading } = useBillingAccess();
	const canView = !accessLoading && access !== "blocked";

	const { goToChoosePlan } = useBillingNavigation();
	const usage = useUsage({ enabled: canView });

	const rows = usage.data?.data?.data?.rows ?? [];
	const isLoading = accessLoading || usage.isPending;
	// A refused read (no billing access) shows no figures; any other failure
	// says so and offers a refresh instead of an empty card (CI-703).
	const hasFailed =
		!isLoading && usage.isError && usage.error?.response?.status !== 403;
	const { data: subscriptionResponse } = useCurrentSubscription({
		enabled: canView,
	});
	const isTrialing = subscriptionResponse?.data?.data?.status === "trialing";

	return (
		<aside className="h-fit rounded-[12px] border border-gray-300 bg-white-base p-5 flex flex-col gap-5">
			<div className="flex flex-col gap-5 border-b border-b-gray-200 pb-5">
				<div>
					<Typography.T2 weight="semibold" className="text-gray-950">
						Current usage
					</Typography.T2>
					<Typography.T4 className="mt-1 text-gray-500">
						{isTrialing
							? "Cycle resets when your trial ends"
							: "Usage resets at the start of each billing cycle"}
					</Typography.T4>
				</div>
				{hasFailed && (
					<div
						role="alert"
						className="flex flex-col gap-3 rounded-[6px] border border-alert-100 bg-alert-25 px-3 py-3"
					>
						<Typography.T5 weight="medium" className="text-alert-600">
							{USAGE_UNAVAILABLE_COPY}
						</Typography.T5>
						<Button
							variant="alert"
							size="sm"
							className="h-8 w-full"
							rightIcon="refresh"
							isPending={usage.isFetching}
							onClick={() => usage.refetch()}
						>
							Refresh
						</Button>
					</div>
				)}
			</div>
			{isLoading ? (
				<div className="flex flex-col gap-3" aria-busy="true">
					<Skeleton className="h-4 w-full" />
					<Skeleton className="h-2.75 w-full" />
				</div>
			) : hasFailed ? (
				<UnavailableRows />
			) : (
				<div className="flex flex-col gap-5">
					<UsageRows rows={rows} canView={canView} />
				</div>
			)}
			{access === "full" && (
				<Button
					variant="secondary"
					size="sm"
					className="h-8 w-full"
					onClick={() => goToChoosePlan()}
				>
					Increase Limit
				</Button>
			)}
			<UpcomingInvoicePanel />
		</aside>
	);
}
