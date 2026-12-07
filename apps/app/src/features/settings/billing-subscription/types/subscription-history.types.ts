import type {
	APIError,
	ApiResponse,
	ServerResponse,
} from "@package/api-client";

export type SubscriptionHistoryTransitionType =
	| "created"
	| "cancelled"
	| "past_due"
	| "suspended"
	| "recovered"
	| "cancellation_scheduled"
	| "resumed"
	| "trial_started"
	| "trial_extended"
	| "trial_expired"
	| "activated"
	| "trial_converted"
	| "upgraded"
	| "downgrade_scheduled"
	| "downgrade_cancelled"
	| "downgrade_applied"
	| "cycle_switched_to_annual"
	| "cycle_switch_to_monthly_scheduled"
	| "cycle_switch_to_monthly_cancelled"
	| "cycle_switch_to_monthly_applied";

export interface SubscriptionHistoryItem {
	uuid: string;
	transition_type: SubscriptionHistoryTransitionType;
	from_plan_id: number | null;
	to_plan_id: number | null;
	actor_id: string | null;
	created_at: string;
}

interface SubscriptionHistoryData {
	items: SubscriptionHistoryItem[];
	total: number;
	limit: number;
	offset: number;
}

export interface SubscriptionHistoryParams {
	limit?: number;
	offset?: number;
}

export namespace SubscriptionHistoryQuery {
	export type ServerResponseType = ServerResponse<SubscriptionHistoryData>;
	export type AxiosResponseType = ApiResponse<SubscriptionHistoryData>;
	export type ErrorResponseType = APIError<string, null>;
}
