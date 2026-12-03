import type {
	APIError,
	ApiResponse,
	ServerResponse,
} from "@package/api-client";
import type { z } from "zod";
import type {
	notScheduledReasonSchema,
	notScheduledUpcomingInvoiceSchema,
	scheduledUpcomingInvoiceSchema,
	upcomingInvoiceSchema,
} from "../schemas/upcoming-invoice.schema";
import type { CheckoutErrors } from "./checkout.types";

export type UpcomingInvoice = z.infer<typeof upcomingInvoiceSchema>;
export type ScheduledUpcomingInvoice = z.infer<
	typeof scheduledUpcomingInvoiceSchema
>;
export type NotScheduledUpcomingInvoice = z.infer<
	typeof notScheduledUpcomingInvoiceSchema
>;
export type NotScheduledReason = z.infer<typeof notScheduledReasonSchema>;

export namespace UpcomingInvoiceQuery {
	export type ServerResponseType = ServerResponse<UpcomingInvoice>;
	export type AxiosResponseType = ApiResponse<UpcomingInvoice>;
	export type ErrorResponseType = APIError<string, CheckoutErrors>;
}
