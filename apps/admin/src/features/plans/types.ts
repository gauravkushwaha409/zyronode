import type { APIError, ApiResponse } from "@package/api-client";

export interface Subscription {
	id: string;
	name: string;
	slug: string;
	description: string | null;
	monthlyPrice: number;
	annualPrice: number;
	stripeProductId: string | null;
	stripeMonthlyPriceId: string | null;
	stripeAnnualPriceId: string | null;
	maxMembers: number | null;
	maxVisitors: number | null;
	isActive: boolean;
	createdAt: string;
	updatedAt: string;
}

export interface SubscriptionPayload {
	name: string;
	slug: string;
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

export type SubscriptionsResponse = ApiResponse<{ items: Subscription[] }>;
export type SubscriptionResponse = ApiResponse<Subscription>;
export type SubscriptionsError = APIError;
