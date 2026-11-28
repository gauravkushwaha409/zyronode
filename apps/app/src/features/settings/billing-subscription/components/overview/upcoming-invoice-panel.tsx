import { Badge, Button, Icon, Skeleton, Typography } from "@package/ui";
import {
	CHECKOUT_ERROR_CODE,
	getErrorCode,
} from "../../helpers/checkout-errors";
import { formatMinorUnits } from "../../helpers/format-money";
import {
	discountLabel,
	formatInvoiceDate,
} from "../../helpers/upcoming-invoice";
import { useBillingAccess } from "../../hooks/custom/use-billing-access";
import { useUpcomingInvoiceDialog } from "../../hooks/dialog/use-subscription-dialog";
import { useCurrentSubscription } from "../../hooks/query/use-current-subscription.query";
import { useUpcomingInvoice } from "../../hooks/query/use-upcoming-invoice.query";

const PANEL_CLASS =
	"flex items-start gap-2 rounded-md bg-primary-50 py-3 px-4 text-primary-600 border border-primary-100";

function Message({
	children,
	iconAbove = false,
}: {
	children: string;
	/** The icon on its own line above the text (the "No further invoices" note). */
	iconAbove?: boolean;
}) {
	return (
		<div className={iconAbove ? `${PANEL_CLASS} flex-col gap-3` : PANEL_CLASS}>
			<Icon name="invoice-04" className="h-4 w-4 shrink-0 text-primary-600" />
			<Typography.T5 weight="medium">{children}</Typography.T5>
		</div>
	);
}

/** Upcoming invoice on the Current usage card: amount, due date, discounts. */
export function UpcomingInvoicePanel() {
	const { access, isLoading: accessLoading } = useBillingAccess();
	const dialog = useUpcomingInvoiceDialog();
	const enabled = !accessLoading && access !== "blocked";
	const query = useUpcomingInvoice({ enabled });
	const { data: subscriptionResponse } = useCurrentSubscription({ enabled });

	if (accessLoading || query.isPending) {
		return <Skeleton className="h-28 w-full" />;
	}

	if (query.isError) {
		const code = getErrorCode(query.error);
		// Only the Stripe outage has a Retry; any other refusal shows nothing.
		if (code !== CHECKOUT_ERROR_CODE.UPCOMING_INVOICE_UNAVAILABLE) return null;
		return (
			<div className={`${PANEL_CLASS} flex-col`}>
				<div className="flex items-start gap-2">
					<Icon name="invoice-04" className="h-4 w-4 text-primary-600" />
					<Typography.T5 weight="medium">
						Couldn't load your upcoming invoice. Try again.
					</Typography.T5>
				</div>
				<Button
					variant="secondary"
					className="bg-white-base w-full"
					disabled={query.isFetching}
					onClick={() => query.refetch()}
				>
					Retry
				</Button>
			</div>
		);
	}

	const invoice = query.data?.data?.data;
	if (!invoice) return null;

	if (!invoice.scheduled) {
		switch (invoice.reason) {
			case "trialing":
				// A trial falls back to Free unless a plan is chosen (CI-129).
				return (
					<Message>
						No invoice is scheduled. Your first invoice is issued when you choose a
						plan.
					</Message>
				);
			case "no_paid_subscription":
				return (
					<Message>
						No invoice is scheduled. Your first invoice is issued when you choose a
						Paid plan.
					</Message>
				);
			case "cancels_at_period_end":
				return (
					<Message iconAbove>
						{invoice.ends_at
							? `No further invoices. Your subscription ends on ${formatInvoiceDate(invoice.ends_at)}.`
							: "No further invoices. Your subscription will not renew."}
					</Message>
				);
			case "downgrade_to_free_scheduled":
				// Nothing more is billed: no amount and no View Invoice (CI-706).
				return (
					<Message>
						No invoice is scheduled. Your plan will switch to Free at the end of your
						current billing cycle. No further charges will be made.
					</Message>
				);
			default:
				// payment_pending: the Payment pending card covers it. suspended and
				// ended: the suspended panel / status card cover them.
				return null;
		}
	}

	const annual = invoice.billing_cycle === "annually";
	// past_due is still scheduled: Stripe retries the failed payment.
	const pastDue = subscriptionResponse?.data?.data?.status === "past_due";

	return (
		<div className="flex flex-col items-start gap-3 rounded-md bg-primary-50 py-3 px-4 text-primary-600 border border-primary-100">
			<div className="flex items-center justify-between w-full">
				<div className="flex items-baseline gap-1">
					<Typography.H6 weight="semibold">
						{formatMinorUnits(invoice.amount_due, invoice.currency)}
					</Typography.H6>
					<Typography.T6>{annual ? "/yr" : "/mo"}</Typography.T6>
				</div>
				<Badge variant={pastDue ? "alert" : "info"}>
					{pastDue ? "Past due" : "Upcoming"}
				</Badge>
			</div>
			<div className="flex items-start gap-2">
				<Icon name="invoice-04" className="h-4 w-4 text-primary-600" />
				<Typography.T5 weight="medium">
					{pastDue && "Last payment failed. "}Next {annual ? "annual" : "monthly"}{" "}
					invoice due {formatInvoiceDate(invoice.due_date)}
				</Typography.T5>
			</div>
			{invoice.discounts.map((discount) => (
				<Typography.T5 key={`${discount.code}-${discount.amount}`}>
					{discountLabel(discount, invoice.currency)}
				</Typography.T5>
			))}
			<Button
				variant="secondary"
				className="bg-white-base w-full"
				onClick={() => dialog.open()}
			>
				View Invoice
			</Button>
		</div>
	);
}
