import type { APIError, ApiResponse } from "@package/api-client";

export namespace AdminOrganization {
	export interface Plan {
		id: string;
		name: string;
		slug: string;
	}

	export interface Row {
		id: string;
		name: string;
		website: string | null;
		phone: string | null;
		industry: string | null;
		plan: Plan | null;
		isActive: boolean;
		createdAt: string;
		updatedAt: string;
		_count: {
			members: number;
			visitors: number;
			conversations: number;
			teams: number;
		};
	}
}

export namespace AdminOrganizationListQuery {
	export interface Params {
		page: number;
		limit: number;
		search?: string;
	}

	export type Response = ApiResponse<AdminOrganization.Row[]>;
	export type ErrorResponse = APIError;
}

export namespace UpdateOrganizationPlanMutation {
	export interface Payload {
		planId: string | null;
	}

	export type Response = ApiResponse<AdminOrganization.Row>;
	export type ErrorResponse = APIError;
}

export namespace AdminOrganizationSubscriptionQuery {
	export interface ResponsePayload {
		id: string;
		name: string;
		planId: string | null;
		plan: AdminOrganization.Plan | null;
		stripeCustomerId: string | null;
		stripeSubscriptionId: string | null;
		subscriptionStatus: string | null;
		subscriptionPeriodEnd: string | null;
	}

	export type Response = ApiResponse<ResponsePayload>;
	export type ErrorResponse = APIError;
}
