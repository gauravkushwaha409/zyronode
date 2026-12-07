import {
	Badge,
	Button,
	DialogWrapper,
	Icon,
	Skeleton,
	Typography,
} from "@package/ui";
import { cn } from "@package/ui/lib/utils";
import { formatMinorUnits } from "../../helpers/format-money";
import {
	DISPLAY_STATUS_LABEL,
	DISPLAY_STATUS_VARIANT,
	invoiceDisplayStatus,
	invoiceDueAt,
} from "../../helpers/invoice-status";
import {
	discountLabel,
	formatInvoiceDate,
	taxLabel,
} from "../../helpers/upcoming-invoice";
import { useBillingAccess } from "../../hooks/custom/use-billing-access";
import {
	useInvoiceDialog,
	useUpcomingInvoiceDialog,
} from "../../hooks/dialog/use-subscription-dialog";
import { useDownloadInvoicePdfMutation } from "../../hooks/mutation/use-download-invoice-pdf.mutation";
import { useCurrentSubscription } from "../../hooks/query/use-current-subscription.query";
import { useUpcomingInvoice } from "../../hooks/query/use-upcoming-invoice.query";
import type { Invoice } from "../../types/billing-history.types";

/** Placeholder support link, the same one the suspended screen uses. */
const CONTACT_SUPPORT_URL = "https://zyronode.com/";

const DIALOG_LAYOUT = {
	dialogHeaderProps: { className: "border-b border-b-gray-200" },
	size: "sm",
	dialogContentProps: {
		className: "h-full w-full",
		position: "right-bottom",
	},
} as const;

function Row({
	label,
	value,
	strong,
}: {
	label: string;
	value: string;
	strong?: boolean;
}) {
	return (
		<div className="flex items-center justify-between gap-4">
			<Typography.T4 className="text-gray-500">{label}</Typography.T4>
			<Typography.T4
				weight={strong ? "semibold" : "medium"}
				className="text-gray-900"
			>
				{value}
			</Typography.T4>
		</div>
	);
}

function Fact({ label, children }: { label: string; children: string }) {
	return (
		<div className="flex flex-col">
			<Typography.T4 className="text-gray-500">{label}</Typography.T4>
			<Typography.T4 weight="medium" className="text-gray-900 mt-1.5">
				{children}
			</Typography.T4>
		</div>
	);
}

function formatOptionalDate(value: string | null | undefined) {
	return value ? formatInvoiceDate(value) : "—";
}

/**
 * The invoice dialog. Opened without data (Overview "View Invoice") it shows
 * the upcoming invoice; opened on a Billing History row it shows that invoice
 * by its status (CHATBOQ-2105).
 */
export function UpcomingInvoiceDialog() {
	const dialog = useInvoiceDialog();
	const invoice = dialog.isOpen ? dialog.dialogData?.invoice : undefined;
	return invoice ? (
		<StoredInvoiceDialog invoice={invoice} onClose={dialog.close} />
	) : (
		<NextInvoiceDialog />
	);
}

/** "Monthly Invoice" / "Annual Invoice" from the billed period's length. */
function invoiceTitle(invoice: Invoice) {
	if (!invoice.period_start || !invoice.period_end) return "Invoice";
	const days =
		(new Date(invoice.period_end).getTime() -
			new Date(invoice.period_start).getTime()) /
		86_400_000;
	if (days >= 300) return "Annual Invoice";
	if (days >= 25) return "Monthly Invoice";
	return "Invoice";
}

const STRIPE_STATUS_LABEL: Record<Invoice["status"], string> = {
	draft: "Draft",
	open: "Open",
	paid: "Paid",
	void: "Void",
	uncollectible: "Uncollectible",
};

function MessageBox({
	tone,
	children,
}: {
	tone: "warning" | "alert";
	children: string;
}) {
	return (
		<div
			className={cn(
				"rounded-md border px-4 py-3",
				tone === "warning"
					? "border-orange-border bg-orange-fill text-orange-primary"
					: "border-alert-100 bg-alert-25 text-alert-600",
			)}
		>
			<Typography.T5 weight="medium">{children}</Typography.T5>
		</div>
	);
}

function StoredInvoiceDialog({
	invoice,
	onClose,
}: {
	invoice: Invoice;
	onClose: () => void;
}) {
	const { access } = useBillingAccess();
	const downloadPdf = useDownloadInvoicePdfMutation();
	const status = invoiceDisplayStatus(invoice);
	const label = DISPLAY_STATUS_LABEL[status];
	const variant = DISPLAY_STATUS_VARIANT[status];
	const money = (amount: number) => formatMinorUnits(amount, invoice.currency);
	const canManage = access === "full";
	const unpaid = status === "overdue" || status === "failed";

	return (
		<DialogWrapper
			{...DIALOG_LAYOUT}
			open
			onOpenChange={onClose}
			title={invoiceTitle(invoice)}
			Header={
				<div className="flex items-center gap-2 mb-1">
					<Typography.T2 weight="semibold" className="text-gray-900">
						{invoiceTitle(invoice)}
					</Typography.T2>
					<Badge variant={variant} dot radius="rounded" size="xs">
						{label}
					</Badge>
				</div>
			}
			description={
				invoice.issued_at
					? `Invoice Issue date ${formatInvoiceDate(invoice.issued_at)}`
					: undefined
			}
		>
			<div className="flex flex-col gap-6 px-5 py-4">
				<div className="grid grid-cols-2 gap-x-4 gap-y-6">
					<Fact label="Due Date">{formatOptionalDate(invoiceDueAt(invoice))}</Fact>
					<Fact label="Status">{label}</Fact>
					{status === "paid" && (
						<>
							<div className="flex flex-col">
								<Typography.T4 className="text-gray-500">Invoice Number</Typography.T4>
								{invoice.hosted_invoice_url ? (
									<a
										href={invoice.hosted_invoice_url}
										target="_blank"
										rel="noopener noreferrer"
										className="typo-t4 font-medium text-primary-600 underline mt-1.5 w-fit"
									>
										{invoice.invoice_number ?? invoice.uuid.slice(0, 8)}
									</a>
								) : (
									<Typography.T4 weight="medium" className="text-gray-900 mt-1.5">
										{invoice.invoice_number ?? "—"}
									</Typography.T4>
								)}
							</div>
							<Fact label="Invoice Status">{STRIPE_STATUS_LABEL[invoice.status]}</Fact>
						</>
					)}
				</div>

				<div className="h-px bg-gray-200" />

				{invoice.period_start && invoice.period_end && (
					<Typography.T4 className="text-gray-500 italic">
						This covers your team from {formatInvoiceDate(invoice.period_start)} to{" "}
						{formatInvoiceDate(invoice.period_end)}.
					</Typography.T4>
				)}

				<div className="flex flex-col gap-3">
					{invoice.discount_code && invoice.discount_amount !== 0 && (
						<Typography.T4 className="text-gray-500">
							{discountLabel(
								{
									code: invoice.discount_code,
									amount: Math.abs(invoice.discount_amount),
								},
								invoice.currency,
							)}
						</Typography.T4>
					)}
					{(status === "paid" || invoice.tax_amount > 0) && (
						<Row label="Taxes" value={money(invoice.tax_amount)} strong />
					)}
					<Row label="Total Charges" value={money(invoice.amount_due)} strong />
				</div>

				{status === "pending" && (
					<MessageBox tone="warning">
						Payment is being processed. We will update the invoice once the payment is
						confirmed.
					</MessageBox>
				)}
				{status === "overdue" && (
					<MessageBox tone="alert">Payment wasn't completed by due date</MessageBox>
				)}
				{status === "failed" && (
					<MessageBox tone="alert">
						We couldn't complete the payment for this invoice. Please try again to
						keep your subscription active.
					</MessageBox>
				)}

				{unpaid && (
					<div className="flex flex-col gap-4">
						{canManage && invoice.hosted_invoice_url && (
							// Stripe's hosted page for this invoice: pays it with any card.
							<Button
								variant="default"
								className="w-full"
								onClick={() =>
									window.open(
										invoice.hosted_invoice_url as string,
										"_blank",
										"noopener,noreferrer",
									)
								}
							>
								Stripe Checkout
							</Button>
						)}
						{status === "failed" && (
							<Button
								variant="secondary"
								className="w-full"
								rightIcon="link"
								onClick={() =>
									window.open(CONTACT_SUPPORT_URL, "_blank", "noopener,noreferrer")
								}
							>
								Contact Support
							</Button>
						)}
					</div>
				)}

				{status === "paid" && canManage && invoice.invoice_pdf_url && (
					<button
						type="button"
						disabled={downloadPdf.isPending}
						onClick={() => downloadPdf.mutate(invoice)}
						className="flex w-full items-center justify-center gap-2 rounded-md border border-gray-200 bg-gray-50 py-2.5 typo-t5 font-medium text-gray-900 disabled:opacity-60"
					>
						<span className="underline">Download PDF</span>
						<Icon name="download" className="h-4 w-4" />
					</button>
				)}
			</div>
		</DialogWrapper>
	);
}

/** The Overview "View Invoice": Stripe's preview of the next invoice. */
function NextInvoiceDialog() {
	const dialog = useUpcomingInvoiceDialog();
	// Same query as the card, so both always show the same amount and date.
	const query = useUpcomingInvoice({ enabled: dialog.isOpen });
	const { data: subscriptionResponse } = useCurrentSubscription({
		enabled: dialog.isOpen,
	});
	const data = query.data?.data?.data;
	const invoice = data?.scheduled ? data : null;
	const money = (amount: number) =>
		formatMinorUnits(amount, invoice?.currency ?? "usd");
	const isTrial = data?.scheduled === false && data.reason === "trialing";
	const isPastDue =
		!!invoice && subscriptionResponse?.data?.data?.status === "past_due";
	const statusLabel = isTrial ? "None" : isPastDue ? "Past due" : "Upcoming";

	return (
		<DialogWrapper
			{...DIALOG_LAYOUT}
			open={dialog.isOpen}
			onOpenChange={dialog.close}
			title="Monthly Invoice"
			Header={
				<div className="flex items-center gap-2 mb-1">
					<Typography.T2 weight="semibold" className="text-gray-900">
						Upcoming Invoice
					</Typography.T2>
					<Badge variant={isPastDue ? "alert" : "info"} size={"sm"}>
						{statusLabel}
					</Badge>
				</div>
			}
			description={
				isTrial
					? "No invoice scheduled"
					: invoice
						? `Invoice Issue date ${formatInvoiceDate(invoice.due_date)}`
						: undefined
			}
		>
			<div className="flex flex-col gap-6 px-5 py-4">
				{query.isPending && <Skeleton className="h-40 w-full" />}
				{query.isError && (
					<div className="flex flex-col items-start gap-3">
						<Typography.T4 className="text-gray-500">
							Couldn't load your upcoming invoice. Try again.
						</Typography.T4>
						<Button
							variant="secondary"
							size="sm"
							disabled={query.isFetching}
							onClick={() => query.refetch()}
						>
							Retry
						</Button>
					</div>
				)}
				{data && !invoice && (
					<Typography.T4 className="text-gray-500">
						{isTrial
							? "No invoice is scheduled. Your first invoice is issued when you choose a plan."
							: "No invoice is scheduled."}
					</Typography.T4>
				)}
				{invoice && (
					<>
						<div className="grid grid-cols-2 gap-4">
							<Fact label="Due Date">{formatInvoiceDate(invoice.due_date)}</Fact>
							<Fact label="Status">{statusLabel}</Fact>
						</div>

						<div className="h-px bg-gray-200" />

						<Typography.T4 className="text-gray-500 italic">
							This covers your team from {formatInvoiceDate(invoice.period_start)} to{" "}
							{formatInvoiceDate(invoice.period_end)}.
						</Typography.T4>

						{invoice.scheduled_change && (
							<Typography.T4 className="text-gray-500">
								Your change to {invoice.scheduled_change.plan_name} takes effect on{" "}
								{formatInvoiceDate(invoice.scheduled_change.effective_at)}.
							</Typography.T4>
						)}

						<div className="flex flex-col gap-3">
							{invoice.lines.map((line) => (
								<Row
									key={`${line.description}-${line.amount}-${line.period_start ?? ""}-${line.period_end ?? ""}`}
									label={line.description}
									value={money(line.amount)}
								/>
							))}
							{invoice.discounts.map((discount) => (
								<Typography.T4
									key={`${discount.code}-${discount.amount}`}
									className="text-gray-500"
								>
									{discountLabel(discount, invoice.currency)}
								</Typography.T4>
							))}
							<Row label="Subtotal" value={money(invoice.subtotal)} />
							{invoice.taxes.map((tax) => (
								<Row
									key={`${tax.name}-${tax.rate_percent}-${tax.jurisdiction ?? ""}`}
									label={taxLabel(tax)}
									value={money(tax.amount)}
								/>
							))}
							{invoice.credit_applied !== 0 && (
								<Row
									label="Credit applied"
									value={`−${money(invoice.credit_applied)}`}
								/>
							)}
							<Row label="Total Charges" value={money(invoice.total)} strong />
							{invoice.amount_due !== invoice.total && (
								<Row label="Amount due" value={money(invoice.amount_due)} strong />
							)}
						</div>
					</>
				)}
			</div>
		</DialogWrapper>
	);
}
