import {
	Badge,
	type ColumnDef,
	DropdownActions,
	Icon,
	Typography,
} from "@package/ui";
import {
	DISPLAY_STATUS_LABEL,
	DISPLAY_STATUS_VARIANT,
	invoiceDisplayStatus,
	invoiceDueAt,
	RETRYABLE_DISPLAY_STATUSES,
} from "../../helpers/invoice-status";
import { invoicePackLabel } from "../../helpers/token-pack";
import type {
	Invoice,
	InvoiceDisplayStatus,
} from "../../types/billing-history.types";

/** The status filter, on the member-facing status (CHATBOQ-2105). */
export const STATUS_OPTIONS: {
	value: InvoiceDisplayStatus | "all";
	label: string;
}[] = [
	{ value: "all", label: "All Status" },
	{ value: "paid", label: DISPLAY_STATUS_LABEL.paid },
	{ value: "upcoming", label: DISPLAY_STATUS_LABEL.upcoming },
	{ value: "pending", label: DISPLAY_STATUS_LABEL.pending },
	{ value: "overdue", label: DISPLAY_STATUS_LABEL.overdue },
	{ value: "failed", label: DISPLAY_STATUS_LABEL.failed },
	{ value: "void", label: DISPLAY_STATUS_LABEL.void },
];

function formatInvoiceAmount(amountInCents: number, currency: string) {
	return new Intl.NumberFormat("en-US", {
		style: "currency",
		currency: currency.toUpperCase(),
	}).format(amountInCents / 100);
}

/** "LAUNCH20 −17.00": the coupon code and the amount it took off. */
function formatInvoiceDiscount(code: string, amountInCents: number) {
	return `${code} −${(Math.abs(amountInCents) / 100).toFixed(2)}`;
}

export function formatInvoiceDate(value: string | null | undefined) {
	if (!value) return "—";
	return new Date(value).toLocaleDateString("en-US", {
		month: "long",
		day: "numeric",
		year: "numeric",
	});
}

export type InvoiceNumberSort = "asc" | "desc";

export function BillingHistoryColumns({
	openActions,
	setOpenActions,
	showTax = false,
	showDiscount = false,
	onToggleSort,
	canDownload,
	onDownload,
	onView,
	canRetry,
	onRetry,
}: {
	/** Manage billing only: shows Retry Payment on failed / overdue rows. */
	canRetry: boolean;
	/** Opens the retry payment dialog (CHATBOQ-2107). */
	onRetry: (invoice: Invoice) => void;
	/** Opens the invoice dialog (CHATBOQ-2105). */
	onView: (invoice: Invoice) => void;
	openActions: string | null;
	setOpenActions: (id: string | null) => void;
	/** Flips the Invoice No. sort of the loaded page (CI-702). */
	onToggleSort: () => void;
	/** Invoice download is left out for view-only members (Manage billing). */
	canDownload: boolean;
	/** Saves the invoice PDF in place (CI-673). */
	onDownload: (invoice: Invoice) => void;
	/** Shown only when some invoice carries tax, so tax-off stays unchanged. */
	showTax?: boolean;
	/** Shown only when some invoice on the page carries a discount (CI-702). */
	showDiscount?: boolean;
}): ColumnDef<Invoice>[] {
	const taxColumn: ColumnDef<Invoice>[] = showTax
		? [
				{
					id: "tax",
					header: "Tax",
					size: 140,
					cell: ({ row }) =>
						row.original.tax_amount > 0 ? (
							<Typography.T3 weight="medium" className="text-gray-800">
								{formatInvoiceAmount(row.original.tax_amount, row.original.currency)}
							</Typography.T3>
						) : (
							<Typography.T3 className="text-gray-400">—</Typography.T3>
						),
				},
			]
		: [];
	const discountColumn: ColumnDef<Invoice>[] = showDiscount
		? [
				{
					id: "discount",
					header: "Discount",
					size: 180,
					cell: ({ row }) => {
						const { discount_code, discount_amount } = row.original;
						return discount_code && discount_amount !== 0 ? (
							<Typography.T3 weight="medium" className="text-gray-800">
								{formatInvoiceDiscount(discount_code, discount_amount)}
							</Typography.T3>
						) : (
							<Typography.T3 className="text-gray-400">—</Typography.T3>
						);
					},
				},
			]
		: [];
	return [
		{
			accessorKey: "invoice_number",
			header: () => (
				<button
					type="button"
					onClick={onToggleSort}
					className="flex items-center gap-1 typo-t3 font-medium text-gray-950"
				>
					Invoice No.
					<Icon name="dual-arrow" className="h-4 w-4 text-gray-600" />
				</button>
			),
			size: 240,
			cell: ({ row }) => (
				<div className="flex items-center justify-between gap-3">
					<div className="flex flex-col">
						<Typography.T3 weight="semibold" className="text-gray-950">
							{row.original.invoice_number ??
								`Draft · ${row.original.uuid.slice(0, 8)}`}
						</Typography.T3>
						{row.original.invoice_type === "token_pack" &&
							row.original.line_label && (
								<Typography.T5 className="text-gray-500">
									{invoicePackLabel(row.original.line_label)}
								</Typography.T5>
							)}
					</div>
					{canRetry &&
						RETRYABLE_DISPLAY_STATUSES.has(invoiceDisplayStatus(row.original)) && (
							<button
								type="button"
								onClick={() => onRetry(row.original)}
								className="shrink-0 typo-t5 font-medium text-primary-600 hover:underline"
							>
								Retry Payment
							</button>
						)}
				</div>
			),
		},
		{
			id: "due_at",
			header: "Due Date",
			size: 220,
			cell: ({ row }) => (
				<Badge variant="secondary" size="sm">
					{formatInvoiceDate(invoiceDueAt(row.original))}
				</Badge>
			),
		},
		{
			id: "status",
			header: "Status",
			size: 140,
			cell: ({ row }) => {
				const status = invoiceDisplayStatus(row.original);
				return (
					<Badge
						variant={DISPLAY_STATUS_VARIANT[status]}
						dot
						radius="rounded"
						size="xs"
					>
						{DISPLAY_STATUS_LABEL[status]}
					</Badge>
				);
			},
		},
		{
			accessorKey: "amount_due",
			header: "Invoice Total ($)",
			size: 180,
			cell: ({ row }) => (
				<div className="flex flex-col">
					<Typography.T3 weight="medium" className="text-gray-800">
						{formatInvoiceAmount(row.original.amount_due, row.original.currency)}
					</Typography.T3>
				</div>
			),
		},
		...taxColumn,
		...discountColumn,
		{
			id: "actions",
			header: "",
			size: 60,
			cell: ({ row }) => {
				const invoice = row.original;
				return (
					<DropdownActions
						open={openActions === invoice.uuid}
						onOpenChange={(open) => setOpenActions(open ? invoice.uuid : null)}
						items={[
							{
								label: "View Details",
								icon: "eye-on" as const,
								onClick: () => onView(invoice),
							},
							...(canDownload && invoice.invoice_pdf_url
								? [
										{
											label: "Download Invoice",
											icon: "download" as const,
											onClick: () => onDownload(invoice),
										},
									]
								: []),
						]}
					/>
				);
			},
		},
	];
}
