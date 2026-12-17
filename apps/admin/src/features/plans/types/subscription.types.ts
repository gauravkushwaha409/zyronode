import type { APIError, ApiResponse } from "@package/api-client";

export interface Subscription {
	id: string;
	serialId: number;
	name: string;
	description: string | null;
	monthlyPrice: number;
	annualPrice: number;
	stripeProductId: string | null;
	stripeMonthlyPriceId: string | null;
	stripeAnnualPriceId: string | null;
	maxMembers: number | null;
	maxVisitors: number | null;
	isActive: boolean;
	isDefault: boolean;
	isTrial: boolean;
	createdAt: string;
	updatedAt: string;
}

export interface SubscriptionPayload {
	name: string;
	description?: string;
	monthlyPrice?: number;
	annualPrice?: number;
	stripeProductId?: string;
	stripeMonthlyPriceId?: string;
	stripeAnnualPriceId?: string;
	maxMembers?: number;
	maxVisitors?: number;
	isActive?: boolean;
}

export interface UpdateBillingSettingsPayload {
	defaultPlanId?: string;
	trialPlanId?: string;
}

export namespace PlansQuery {
	export type ServerResponseType = ApiResponse<{ items: Subscription[] }>;
	export type AxiosResponseType = ApiResponse<{ items: Subscription[] }>;
	export type ErrorResponseType = APIError<string, null>;
}

export namespace SubscriptionQuery {
	export type ServerResponseType = ApiResponse<Subscription>;
	export type AxiosResponseType = ApiResponse<Subscription>;
	export type ErrorResponseType = APIError<string, null>;
}

export type SubscriptionsResponse = PlansQuery.ServerResponseType;
export type SubscriptionResponse = SubscriptionQuery.ServerResponseType;
export type SubscriptionsError = APIError;
