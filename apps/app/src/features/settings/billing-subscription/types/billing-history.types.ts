import type {
	APIError,
	ApiResponse,
	AxiosResponse,
	ServerResponse,
} from "@package/api-client";
import type { z } from "zod";
import type {
	invoiceDeclineReasonSchema,
	invoiceDisplayStatusSchema,
	invoiceSchema,
	invoiceStatusSchema,
	payInvoiceErrorsSchema,
} from "../schemas/invoice.schema";

export type InvoiceStatus = z.infer<typeof invoiceStatusSchema>;
export type InvoiceDisplayStatus = z.infer<typeof invoiceDisplayStatusSchema>;
export type Invoice = z.infer<typeof invoiceSchema>;
export type InvoiceDeclineReason = z.infer<typeof invoiceDeclineReasonSchema>;
export type PayInvoiceErrors = z.infer<typeof payInvoiceErrorsSchema>;

export interface BillingHistoryFilterParams {
	status?: InvoiceStatus;
	/** Filters on the member-facing status (CHATBOQ-2105). */
	display_status?: InvoiceDisplayStatus;
	from_date?: string;
	to_date?: string;
	limit?: number;
	offset?: number;
}

export namespace BillingHistoryQuery {
	export interface ResponsePayload {
		invoices: Invoice[];
		total: number;
		limit: number;
		offset: number;
	}
	export type ServerResponseType = ServerResponse<ResponsePayload>;
	export type AxiosResponseType = ApiResponse<ResponsePayload>;
	export type ErrorResponseType = APIError<string, null>;
}

export namespace ExportBillingHistoryMutation {
	export interface Payload {
		from_date: string;
		to_date: string;
	}
	export type AxiosResponseType = AxiosResponse<Blob>;
	export type ErrorResponseType = APIError<string, null>;
}

/** `GET /invoices/{uuid}/pdf`: the invoice PDF itself, as a file. */
export namespace DownloadInvoicePdfMutation {
	export type AxiosResponseType = AxiosResponse<Blob>;
	export type ErrorResponseType = APIError<string, null>;
}

/** `POST /invoices/{uuid}/pay`: charges an open invoice again (CHATBOQ-2107). */
export namespace PayInvoiceMutation {
	export type ServerResponseType = ServerResponse<Invoice>;
	export type AxiosResponseType = ApiResponse<Invoice>;
	export type ErrorResponseType = APIError<string, PayInvoiceErrors>;
}
