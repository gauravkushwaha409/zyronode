import type {
	APIError,
	ApiResponse,
	ServerResponse,
} from "@package/api-client";
import type { z } from "zod";
import type {
	billingAddressSchema,
	billingDetailsFormSchema,
	billingDetailsSchema,
	saveBillingDetailsRequestSchema,
} from "../schemas/billing-details.schema";
import type { CheckoutErrors } from "./checkout.types";

export type BillingAddress = z.infer<typeof billingAddressSchema>;
export type BillingDetails = z.infer<typeof billingDetailsSchema>;
export type BillingDetailsFormValues = z.infer<typeof billingDetailsFormSchema>;

export namespace BillingDetailsQuery {
	export type ServerResponseType = ServerResponse<BillingDetails>;
	export type AxiosResponseType = ApiResponse<BillingDetails>;
	export type ErrorResponseType = APIError<string, CheckoutErrors>;
}

export namespace SaveBillingDetailsMutation {
	export type Payload = z.infer<typeof saveBillingDetailsRequestSchema>;
	export type ServerResponseType = ServerResponse<BillingDetails>;
	export type AxiosResponseType = ApiResponse<BillingDetails>;
	export type ErrorResponseType = APIError<string, CheckoutErrors>;
}
