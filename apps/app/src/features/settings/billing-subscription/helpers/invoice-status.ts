import type {
	Invoice,
	InvoiceDisplayStatus,
} from "../types/billing-history.types";

type BadgeVariant = "success" | "info" | "warning" | "alert" | "secondary";

export const DISPLAY_STATUS_LABEL: Record<InvoiceDisplayStatus, string> = {
	paid: "Paid",
	upcoming: "Upcoming",
	pending: "Pending",
	overdue: "Overdue",
	failed: "Failed",
	void: "Void",
};

export const DISPLAY_STATUS_VARIANT: Record<
	InvoiceDisplayStatus,
	BadgeVariant
> = {
	paid: "success",
	upcoming: "info",
	pending: "warning",
	overdue: "alert",
	failed: "alert",
	void: "secondary",
};

/** Statuses a member with Manage billing can retry the payment of. */
export const RETRYABLE_DISPLAY_STATUSES: ReadonlySet<InvoiceDisplayStatus> =
	new Set(["failed", "overdue"]);

/** The invoice's due date: `due_at`, or its issue date before the backend sends it. */
export function invoiceDueAt(
	invoice: Pick<Invoice, "due_at" | "issued_at">,
): string | null {
	return invoice.due_at ?? invoice.issued_at;
}

/**
 * The status the member sees. The server's `display_status` wins; without it
 * (older backend) it is derived from the Stripe status, and an open invoice
 * counts as overdue once its due date has passed, else pending.
 */
export function invoiceDisplayStatus(
	invoice: Pick<Invoice, "display_status" | "status" | "due_at" | "issued_at">,
	now: Date = new Date(),
): InvoiceDisplayStatus {
	if (invoice.display_status) return invoice.display_status;
	switch (invoice.status) {
		case "paid":
			return "paid";
		case "draft":
			return "upcoming";
		case "void":
			return "void";
		case "uncollectible":
			return "failed";
		case "open": {
			const due = invoiceDueAt(invoice);
			return due && new Date(due).getTime() < now.getTime()
				? "overdue"
				: "pending";
		}
	}
}
