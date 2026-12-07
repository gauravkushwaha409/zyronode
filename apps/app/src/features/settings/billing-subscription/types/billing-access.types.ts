import type {
	APIError,
	ApiResponse,
	ServerResponse,
} from "@package/api-client";
import type { z } from "zod";
import type {
	billingAccessContactsSchema,
	billingAccessErrorCodeSchema,
	billingAccessRequestResultSchema,
	billingContactRoleKeySchema,
	billingContactSchema,
	billingViewedRequestSchema,
	billingViewedResultSchema,
} from "../schemas/billing-access.schema";

export type BillingContactRoleKey = z.infer<typeof billingContactRoleKeySchema>;
export type BillingContact = z.infer<typeof billingContactSchema>;
export type BillingAccessContacts = z.infer<typeof billingAccessContactsSchema>;

export type BillingAccessErrorCode = z.infer<
	typeof billingAccessErrorCodeSchema
>;
export type BillingAccessRequestResult = z.infer<
	typeof billingAccessRequestResultSchema
>;
export type BillingViewedResult = z.infer<typeof billingViewedResultSchema>;

export namespace BillingAccessContactsQuery {
	export type ServerResponseType = ServerResponse<BillingAccessContacts>;
	export type AxiosResponseType = ApiResponse<BillingAccessContacts>;
	export type ErrorResponseType = APIError<string, { code?: string } | null>;
}

export namespace RecordBillingViewedMutation {
	export type Payload = z.infer<typeof billingViewedRequestSchema>;
	export type ServerResponseType = ServerResponse<BillingViewedResult>;
	export type AxiosResponseType = ApiResponse<BillingViewedResult>;
	export type ErrorResponseType = APIError<
		string,
		Record<string, unknown> | null
	>;
}

export namespace RequestBillingAccessMutation {
	export type ServerResponseType = ServerResponse<BillingAccessRequestResult>;
	export type AxiosResponseType = ApiResponse<BillingAccessRequestResult>;
	export type ErrorResponseType = APIError<string, { code?: string } | null>;
}
