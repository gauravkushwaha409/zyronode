import { Button, DialogWrapper, Icon, Typography, toast } from "@package/ui";
import { useState } from "react";
import { formatMinorUnits } from "../../helpers/format-money";
import { invoiceDueAt } from "../../helpers/invoice-status";
import { payInvoiceFailure } from "../../helpers/pay-invoice-errors";
import { formatInvoiceDate } from "../../helpers/upcoming-invoice";
import {
	useManagePaymentDialog,
	useRetryPaymentDialog,
} from "../../hooks/dialog/use-subscription-dialog";
import { usePayInvoiceMutation } from "../../hooks/mutation/use-pay-invoice.mutation";
import { useMainPaymentMethod } from "../../hooks/query/use-main-payment-method.query";
import type { Invoice } from "../../types/billing-history.types";

function cardLabel(card: { card_brand: string; card_last4: string }) {
	const brand =
		card.card_brand.length <= 4
			? card.card_brand.toUpperCase()
			: `${card.card_brand[0]?.toUpperCase()}${card.card_brand.slice(1)}`;
	return `${brand} •••• ${card.card_last4}`;
}

function FactRow({ children }: { children: string }) {
	return (
		<div className="flex items-center gap-3">
			<Icon name="tick" className="h-4 w-4 shrink-0 text-green-primary" />
			<Typography.T4 className="text-gray-700">{children}</Typography.T4>
		</div>
	);
}

/**
 * Retry payment of a failed or overdue invoice (CHATBOQ-2107): charges the
 * default payment method again. A decline stays in the dialog with the reason
 * and an Update card action; success closes it with a toast.
 */
export function RetryPaymentDialog() {
	const dialog = useRetryPaymentDialog();
	const invoice = dialog.isOpen ? dialog.dialogData?.invoice : undefined;
	// Mounted only while open, so the card lookup and the decline state start
	// fresh for each invoice.
	return invoice ? (
		<RetryPaymentContent invoice={invoice} onClose={dialog.close} />
	) : null;
}

function RetryPaymentContent({
	invoice,
	onClose,
}: {
	invoice: Invoice;
	onClose: () => void;
}) {
	const paymentDialog = useManagePaymentDialog();
	const payInvoice = usePayInvoiceMutation();
	const { data: mainMethodResponse } = useMainPaymentMethod();
	const [declined, setDeclined] = useState<string | null>(null);
	const mainMethod = mainMethodResponse?.data?.data ?? null;
	// Stays open while the charge runs, so its result is always shown.
	const close = () => {
		if (!payInvoice.isPending) onClose();
	};

	const number = invoice.invoice_number ?? invoice.uuid.slice(0, 8);
	const amount = formatMinorUnits(invoice.amount_due, invoice.currency);
	const dueAt = invoiceDueAt(invoice);

	function retry() {
		setDeclined(null);
		payInvoice.mutate(invoice.uuid, {
			onSuccess: (response) => {
				const paid = response.data?.data;
				if (paid?.display_status === "pending") {
					toast.success(
						"Payment is being processed. We will update the invoice once the payment is confirmed.",
					);
				} else {
					toast.success(`Payment successful. Invoice ${number} is paid.`);
				}
				onClose();
			},
			onError: (error) => {
				const failure = payInvoiceFailure(error);
				if (failure.kind === "declined") {
					setDeclined(failure.message);
					return;
				}
				if (failure.message) toast.error(failure.message);
				onClose();
			},
		});
	}

	return (
		<DialogWrapper
			dialogHeaderProps={{ className: "border-b border-b-gray-200" }}
			open
			onOpenChange={close}
			title="Retry Payment"
			size="sm"
			footer={
				<div className="w-full grid grid-cols-2 gap-4">
					<Button variant="secondary" onClick={close}>
						Cancel
					</Button>
					{declined ? (
						<Button
							variant="default"
							onClick={() => {
								onClose();
								paymentDialog.open();
							}}
						>
							Update card
						</Button>
					) : (
						<Button
							variant="default"
							disabled={payInvoice.isPending}
							isPending={payInvoice.isPending}
							onClick={retry}
						>
							Retry
						</Button>
					)}
				</div>
			}
		>
			<div className="flex flex-col gap-5 p-6">
				<Typography.T3 className="text-gray-700">
					We'll try the payment for this invoice again, using your default payment
					method:
				</Typography.T3>
				<div className="flex flex-col gap-4">
					<FactRow>{`Invoice ${number}`}</FactRow>
					<FactRow>{`Amount due ${amount}`}</FactRow>
					<FactRow>
						{dueAt ? `Due ${formatInvoiceDate(dueAt)}` : "Due date not available"}
					</FactRow>
					<FactRow>
						{mainMethod
							? `Charged to ${cardLabel(mainMethod)}`
							: "Charged to your default payment method"}
					</FactRow>
				</div>
				{declined ? (
					<div
						role="alert"
						className="rounded-md border border-alert-100 bg-alert-25 px-4 py-3 text-alert-600"
					>
						<Typography.T5 weight="medium">{declined}</Typography.T5>
					</div>
				) : (
					<div className="rounded-md border border-orange-border bg-orange-fill px-4 py-3 text-orange-primary">
						<Typography.T5 weight="medium">
							If your card is declined, update your card and try again.
						</Typography.T5>
					</div>
				)}
			</div>
		</DialogWrapper>
	);
}
