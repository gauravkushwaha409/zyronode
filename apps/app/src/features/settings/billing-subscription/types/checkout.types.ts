import type {
	APIError,
	ApiResponse,
	ServerResponse,
} from "@package/api-client";
import type { z } from "zod";
import type {
	cancelCheckoutAttemptSchema,
	checkoutAttemptSessionSchema,
	checkoutErrorsSchema,
	checkoutPreviewSchema,
	checkoutReturnSearchSchema,
	checkoutSearchSchema,
	currentCheckoutAttemptSchema,
} from "../schemas/checkout.schema";
import type { BillingAddress } from "./billing-details.types";

export type CheckoutErrors = z.infer<typeof checkoutErrorsSchema>;
export type CheckoutSearch = z.infer<typeof checkoutSearchSchema>;
export type CheckoutReturnSearch = z.infer<typeof checkoutReturnSearchSchema>;
export type CheckoutPreview = z.infer<typeof checkoutPreviewSchema>;
export type CheckoutAttemptSession = z.infer<
	typeof checkoutAttemptSessionSchema
>;
export type CurrentCheckoutAttempt = NonNullable<
	z.infer<typeof currentCheckoutAttemptSchema>
>;

export namespace CheckoutPreviewQuery {
	export interface Payload {
		plan_id: number;
		/** Sent once the address is complete; tax is calculated from it. */
		billing_address?: BillingAddress;
	}
	export type ServerResponseType = ServerResponse<CheckoutPreview>;
	export type AxiosResponseType = ApiResponse<CheckoutPreview>;
	export type ErrorResponseType = APIError<string, CheckoutErrors>;
}

export namespace CurrentCheckoutAttemptQuery {
	export type ResponsePayload = z.infer<typeof currentCheckoutAttemptSchema>;
	export type ServerResponseType = ServerResponse<ResponsePayload>;
	export type AxiosResponseType = ApiResponse<ResponsePayload>;
	export type ErrorResponseType = APIError<string, CheckoutErrors>;
}

/** How the card paid with at checkout ended up (null: a payment from before cards were saved). */
export type CheckoutCardSaveOutcome =
	| "saved"
	| "already_saved"
	| "limit_reached"
	| "failed";

export interface LatestCheckoutResult {
	attempt_uuid: string;
	closed_at: string | null;
	card_save_outcome: CheckoutCardSaveOutcome | null;
}

export namespace LatestCheckoutResultQuery {
	export type ResponsePayload = LatestCheckoutResult | null;
	export type ServerResponseType = ServerResponse<ResponsePayload>;
	export type AxiosResponseType = ApiResponse<ResponsePayload>;
	export type ErrorResponseType = APIError<string, CheckoutErrors>;
}

export namespace CancelCheckoutAttemptMutation {
	export interface Payload {
		attempt_uuid: string;
	}
	export type ResponsePayload = z.infer<typeof cancelCheckoutAttemptSchema>;
	export type ServerResponseType = ServerResponse<ResponsePayload>;
	export type AxiosResponseType = ApiResponse<ResponsePayload>;
	export type ErrorResponseType = APIError<string, CheckoutErrors>;
}

export namespace CreateCheckoutSessionMutation {
	export interface Payload {
		plan_id: number;
		success_url: string;
		cancel_url: string;
	}
	export interface ResponsePayload {
		checkout_session_id: string;
		checkout_url: string;
	}
	export type ServerResponseType = ServerResponse<ResponsePayload>;
	export type AxiosResponseType = ApiResponse<ResponsePayload>;
	export type ErrorResponseType = APIError<string, null>;
}
