import { Button, type DateRange, Input, SelectWrapper } from "@package/ui";
import type { InvoiceDisplayStatus } from "../../types/billing-history.types";
import { STATUS_OPTIONS } from "./billing-history-columns";
import { BillingHistoryDateRangeFilter } from "./billing-history-date-range-filter";

export function BillingHistoryFilter({
	search,
	setSearch,
	status,
	setStatus,
	dateRange,
	setDateRange,
	onExport,
	isExporting,
}: {
	search: string;
	setSearch: (value: string) => void;
	status: InvoiceDisplayStatus | "all";
	setStatus: (value: InvoiceDisplayStatus | "all") => void;
	dateRange?: DateRange;
	setDateRange: (range: DateRange | undefined) => void;
	onExport: () => void;
	isExporting: boolean;
}) {
	return (
		<div className="flex items-center justify-between gap-4 flex-wrap">
			<Input
				placeholder="Search Invoice..."
				leftIcon="search"
				className="w-100"
				value={search}
				onChange={(e) => setSearch(e.target.value)}
			/>

			{/* Status sits on the right with the date range and Export (CI-702). */}
			<div className="flex items-center gap-3">
				<SelectWrapper
					value={status}
					onValueChange={(value) => setStatus(value as InvoiceDisplayStatus | "all")}
					options={STATUS_OPTIONS}
					placeholder="All Status"
					selectTriggerProps={{ className: "w-50 text-gray-950 font-medium" }}
					selectContentProps={{ side: "bottom", align: "end", position: "popper" }}
				/>
				<BillingHistoryDateRangeFilter
					{...(dateRange !== undefined ? { value: dateRange } : {})}
					onChange={setDateRange}
				/>
				<Button
					variant="secondary"
					leftIcon="download"
					className="w-fit"
					isPending={isExporting}
					onClick={onExport}
				>
					Export
				</Button>
			</div>
		</div>
	);
}
