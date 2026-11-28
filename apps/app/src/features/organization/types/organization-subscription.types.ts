import type { APIError, ApiResponse } from "@package/api-client";

export namespace OrganizationSubscriptionQuery {
	export interface Plan {
		id: string;
		name: string;
		slug: string;
	}

	export interface ResponsePayload {
		id: string;
		name: string;
		planId: string | null;
		plan: Plan | null;
		stripeCustomerId: string | null;
		stripeSubscriptionId: string | null;
		subscriptionStatus: string | null;
		subscriptionPeriodEnd: string | null;
	}

	export type AxiosResponse = ApiResponse<ResponsePayload>;
	export type ErrorResponse = APIError;
}
