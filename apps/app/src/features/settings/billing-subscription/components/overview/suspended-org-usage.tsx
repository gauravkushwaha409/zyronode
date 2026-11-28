import { Badge, Button, Icon, Typography } from "@package/ui";
import { useListInvoices } from "../../hooks/query/use-list-invoices.query";

function formatInvoiceAmount(amountInCents: number, currency: string) {
	return new Intl.NumberFormat("en-US", {
		style: "currency",
		currency: currency.toUpperCase(),
	}).format(amountInCents / 100);
}

function formatInvoiceDate(value: string | null) {
	if (!value) return "—";
	return new Date(value).toLocaleDateString("en-US", {
		month: "long",
		day: "numeric",
		year: "numeric",
	});
}

export function SuspendedOrgUsage() {
	const restrictedFeatures = [
		"Inbox replies",
		"Live chat & widget",
		"AI replies",
		"Campaigns",
		"Automations",
		"Voice AI",
		"API & integrations",
	];

	// The org is only suspended after an invoice went unpaid, so the most
	// recent open invoice is the one blocking access -- surface its real
	// amount/date instead of the previous hardcoded $149/Sep 12 mock.
	const { data: invoicesResponse } = useListInvoices({
		status: "open",
		limit: 1,
	});
	const outstandingInvoice = invoicesResponse?.data?.data?.invoices?.[0];

	return (
		<aside className="h-fit rounded-[12px] border border-gray-300 bg-white-base p-5 flex flex-col gap-6">
			<div>
				<Typography.T2 weight="semibold" className="text-gray-950">
					Current usage{" "}
				</Typography.T2>
				<Typography.T4 className="mt-1 text-gray-500">
					Usage resets at the start of each billing cycle
				</Typography.T4>
			</div>
			<div className="py-3 px-4 rounded-[6px] border border-warning-100 bg-warning-25">
				<Typography.T5 weight="medium" className="text-warning-600 font-medium">
					New conversations are queued until the payment is done.
				</Typography.T5>
			</div>
			<div className="h-1 w-full border-t border-t-gray-300" />

			<div>
				<Typography.T3 weight="semibold" className="text-gray-950">
					Restricted Features
				</Typography.T3>
				<Typography.T5 className=" text-gray-500 ">
					Nothing has been deleted. Customer-facing features are paused until payment
					succeeds
				</Typography.T5>
			</div>
			<div className="flex flex-col gap-3">
				{restrictedFeatures.map((feature) => (
					<div key={feature} className="flex items-center gap-2">
						<span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-600">
							<Icon name="lock" className="h-4 w-4" />
						</span>
						<Typography.T4 className="text-gray-950 font-medium">
							{feature}
						</Typography.T4>
					</div>
				))}
			</div>
			<Button variant="gray" className=" w-full">
				Contact Support
			</Button>
			<div className=" flex flex-col items-start gap-3 rounded-md bg-primary-50 py-3 px-4 text-primary-600 border border-primary-100">
				<div className=" flex items-center justify-between w-full">
					<div className="flex items-baseline gap-1 text-primary-600">
						<Typography.H6 weight="semibold">
							{outstandingInvoice
								? formatInvoiceAmount(
										outstandingInvoice.amount_due,
										outstandingInvoice.currency,
									)
								: "—"}
						</Typography.H6>
					</div>
					<Badge variant={"alert"}>Past Due</Badge>
				</div>
				<div className="flex items-start gap-2">
					<Icon name="invoice-04" className="h-4 w-4  text-primary-600" />
					<Typography.T5 weight="medium">
						Invoice due {formatInvoiceDate(outstandingInvoice?.issued_at ?? null)}
					</Typography.T5>
				</div>
				<Button
					variant="secondary"
					className=" bg-white-base w-full"
					disabled={!outstandingInvoice?.hosted_invoice_url}
					onClick={() => {
						if (outstandingInvoice?.hosted_invoice_url) {
							window.open(
								outstandingInvoice.hosted_invoice_url,
								"_blank",
								"noopener,noreferrer",
							);
						}
					}}
				>
					View Invoice
				</Button>
			</div>
		</aside>
	);
}
