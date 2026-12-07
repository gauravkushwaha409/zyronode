import { type DateRange, EmptyState, Typography } from "@package/ui";
import { useMemo, useState } from "react";
import { Table } from "@/components/shared/table";
import { invoiceDueAt } from "../../helpers/invoice-status";
import { useBillingAccess } from "../../hooks/custom/use-billing-access";
import {
	useInvoiceDialog,
	useRetryPaymentDialog,
} from "../../hooks/dialog/use-subscription-dialog";
import { useDownloadInvoicePdfMutation } from "../../hooks/mutation/use-download-invoice-pdf.mutation";
import { useExportInvoicesMutation } from "../../hooks/mutation/use-export-invoices.mutation";
import { useListInvoices } from "../../hooks/query/use-list-invoices.query";
import type { InvoiceDisplayStatus } from "../../types/billing-history.types";
import {
	BillingHistoryColumns,
	formatInvoiceDate,
	type InvoiceNumberSort,
} from "../billing-history/billing-history-columns";
import { BillingHistoryEmptyState } from "../billing-history/billing-history-empty-state";
import { BillingHistoryFilter } from "../billing-history/billing-history-filter";

const PAGE_SIZE = 20;
// The export endpoint requires both bounds; this is "from the start of
// billing history" when the user hasn't picked a date range.
const EXPORT_RANGE_START = "1970-01-01";

function toDateParam(date?: Date) {
	if (!date) return undefined;
	return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

// The backend compares to_date with `issued_at <= to_date`, and a bare
// date string parses as midnight -- so a plain toDateParam() on the "to"
// boundary would silently exclude every invoice from the selected end
// date itself. Push it to the end of that day instead.
function toEndOfDayParam(date?: Date) {
	const dateParam = toDateParam(date);
	return dateParam ? `${dateParam}T23:59:59.999` : undefined;
}

export function BillingHistory() {
	const [search, setSearch] = useState("");
	const [status, setStatus] = useState<InvoiceDisplayStatus | "all">("all");
	const [dateRange, setDateRange] = useState<DateRange | undefined>();
	const [openActions, setOpenActions] = useState<string | null>(null);
	const [offset, setOffset] = useState(0);
	const [sort, setSort] = useState<InvoiceNumberSort | null>(null);

	const fromDate = toDateParam(dateRange?.from);
	const toDate = toEndOfDayParam(dateRange?.to);

	const { data, isPending, isError } = useListInvoices({
		...(status !== "all" ? { display_status: status } : {}),
		...(fromDate ? { from_date: fromDate } : {}),
		...(toDate ? { to_date: toDate } : {}),
		limit: PAGE_SIZE,
		offset,
	});
	const exportMutation = useExportInvoicesMutation();
	const downloadPdf = useDownloadInvoicePdfMutation();
	const { access } = useBillingAccess();
	const invoiceDialog = useInvoiceDialog();
	const retryDialog = useRetryPaymentDialog();

	const invoices = data?.data?.data?.invoices ?? [];
	const total = data?.data?.data?.total ?? 0;

	// The backend list endpoint has no free-text search param -- this only
	// filters the currently-loaded page, not the full history. It matches the
	// invoice number or the date text exactly as the Due Date column shows it.
	const filteredInvoices = useMemo(() => {
		const matching = search
			? invoices.filter((invoice) => {
					const term = search.toLowerCase();
					return (
						(invoice.invoice_number ?? invoice.uuid).toLowerCase().includes(term) ||
						formatInvoiceDate(invoiceDueAt(invoice)).toLowerCase().includes(term)
					);
				})
			: invoices;
		if (!sort) return matching;
		// Like search, the sort only orders the loaded page (no backend param).
		// Drafts without a number sort last either way.
		return [...matching].sort((a, b) => {
			if (!a.invoice_number) return b.invoice_number ? 1 : 0;
			if (!b.invoice_number) return -1;
			const order = a.invoice_number.localeCompare(b.invoice_number, "en", {
				numeric: true,
			});
			return sort === "asc" ? order : -order;
		});
	}, [invoices, search, sort]);
	const hasActiveFilters = Boolean(
		search || status !== "all" || dateRange?.from,
	);

	return (
		<div className="py-6 px-11 space-y-6">
			<div className="space-y-1">
				<Typography.T2 weight="semibold" className="text-gray-950">
					Manage Billing History
				</Typography.T2>
				<Typography.T4 className="text-gray-500 font-normal">
					Every invoice raised on this workspace. Receipts and tax documents are
					stored in Stripe.
				</Typography.T4>
			</div>

			<BillingHistoryFilter
				search={search}
				setSearch={setSearch}
				status={status}
				setStatus={(value) => {
					setStatus(value);
					setOffset(0);
				}}
				{...(dateRange !== undefined ? { dateRange } : {})}
				setDateRange={(range) => {
					setDateRange(range);
					setOffset(0);
				}}
				onExport={() => {
					// Without a date filter, clicking Export did nothing -- the
					// endpoint requires both bounds, so default to the full history
					// instead of silently refusing to call it.
					exportMutation.mutate({
						from_date: fromDate ?? EXPORT_RANGE_START,
						to_date: toDate ?? toEndOfDayParam(new Date()) ?? "",
					});
				}}
				isExporting={exportMutation.isPending}
			/>

			<Table
				data={filteredInvoices}
				isPending={isPending}
				isError={isError}
				columns={BillingHistoryColumns({
					openActions,
					setOpenActions,
					showTax: invoices.some((invoice) => invoice.tax_amount > 0),
					showDiscount: invoices.some(
						(invoice) =>
							Boolean(invoice.discount_code) && invoice.discount_amount !== 0,
					),
					onToggleSort: () =>
						setSort((current) => (current === "asc" ? "desc" : "asc")),
					canDownload: access === "full",
					onDownload: (invoice) => downloadPdf.mutate(invoice),
					onView: (invoice) => invoiceDialog.open({ invoice }),
					canRetry: access === "full",
					onRetry: (invoice) => retryDialog.open({ invoice }),
				})}
				emptyState={
					hasActiveFilters ? (
						<EmptyState
							icon="file-search"
							title="No invoices match these filters"
							description="Try a different status or date range, or clear your filters to see all invoices."
						/>
					) : (
						<BillingHistoryEmptyState />
					)
				}
			/>

			{total > PAGE_SIZE && (
				<div className="flex items-center justify-end gap-3">
					<button
						type="button"
						disabled={offset === 0}
						onClick={() => setOffset((prev) => Math.max(0, prev - PAGE_SIZE))}
						className="typo-t4 text-gray-600 disabled:text-gray-300"
					>
						Previous
					</button>
					<span className="typo-t4 text-gray-500">
						{Math.min(offset + PAGE_SIZE, total)} of {total}
					</span>
					<button
						type="button"
						disabled={offset + PAGE_SIZE >= total}
						onClick={() => setOffset((prev) => prev + PAGE_SIZE)}
						className="typo-t4 text-gray-600 disabled:text-gray-300"
					>
						Next
					</button>
				</div>
			)}
		</div>
	);
}
