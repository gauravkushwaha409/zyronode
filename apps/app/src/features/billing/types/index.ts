import type { ApiResponse } from "@package/api-client";

export interface Plan {
	id: string;
	name: string;
	slug: string;
	description: string | null;
	monthlyPrice: number;
	annualPrice: number;
	maxMembers: number | null;
	maxVisitors: number | null;
	isActive: boolean;
	createdAt: string;
	updatedAt: string;
}

export interface OrganizationSubscription {
	id: string;
	name: string;
	planId: string | null;
	plan: Plan | null;
	stripeCustomerId: string | null;
	subscriptionStatus: string | null;
	subscriptionPeriodEnd: string | null;
}

export interface UpdateSubscriptionPayload {
	planId: string;
}

export interface CreateCheckoutSessionPayload {
	planId: string;
	interval: "month" | "year";
}

export type PlansAxiosResponse = ApiResponse<Plan[]>;
export type SubscriptionAxiosResponse = ApiResponse<OrganizationSubscription>;
export type CheckoutSessionAxiosResponse = ApiResponse<{ url: string }>;
