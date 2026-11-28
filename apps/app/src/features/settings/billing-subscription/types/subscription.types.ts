import type {
	APIError,
	ApiResponse,
	ServerResponse,
} from "@package/api-client";
import type { z } from "zod";
import type { CancelSubscriptionPayload } from "../schemas/cancel-subscription.schema";
import type { currentSubscriptionPriceSchema } from "../schemas/current-subscription.schema";
import type { downgradeDeletionImpactSchema } from "../schemas/downgrade-deletion-impact.schema";
import type {
	planChangeCouponSchema,
	planChangeResultSchema,
} from "../schemas/plan-change.schema";
import type { CheckoutErrors } from "./checkout.types";
import type {
	DowngradeOverLimitErrors,
	OverLimitFeature,
} from "./over-limit.types";

export type PlanChangeResult = z.infer<typeof planChangeResultSchema>;
export type PlanChangeCoupon = z.infer<typeof planChangeCouponSchema>;
export type DowngradeDeletionImpact = z.infer<
	typeof downgradeDeletionImpactSchema
>;

export type SubscriptionStatus =
	| "trialing"
	| "active"
	| "past_due"
	| "suspended"
	| "cancelled"
	| "expired";

export type { OverLimitFeature } from "./over-limit.types";

export type CurrentSubscriptionPrice = z.infer<
	typeof currentSubscriptionPriceSchema
>;

export namespace CurrentSubscriptionQuery {
	export interface ResponsePayload extends CurrentSubscriptionPrice {
		subscription_uuid: string;
		plan_id: number;
		status: SubscriptionStatus;
		auto_renew: boolean;
		cancel_at_period_end: boolean;
		current_period_start: string | null;
		current_period_end: string | null;
		billing_cycle: string;
		trial_ends_at: string | null;
		trial_used_at: string | null;
		/** The backend's answer: on the Free plan with the one trial unused. */
		can_start_trial?: boolean;
		/** `trialing` while a trial runs; `ended` when it expired back to Free and
		 * the workspace never paid (derived by the backend); none otherwise. */
		trial_state?: "trialing" | "ended" | null;
		/** With `ended` only: the plan the trial ran on. */
		trialed_plan_id?: number | null;
		/** Whole days left while trialing. */
		trial_days_left?: number | null;
		past_due_at: string | null;
		/** When a past_due organization is suspended; absent on an older backend. */
		grace_period_ends_at?: string | null;
		scheduled_downgrade_plan_id: number | null;
		/**
		 * The scheduled downgrade to Free carries the agreement that Spam and
		 * Archived conversations are permanently deleted when it takes effect.
		 * Cleared with the schedule.
		 */
		data_deletion_acknowledged: boolean;
		data_deletion_acknowledged_at: string | null;
		/** When the subscription started; the free plan has no billing period. */
		created_at?: string | null;
		/** Tax is on, the workspace has no billing address and the caller can manage billing. */
		billing_details_missing: boolean;
	}
	export type ServerResponseType = ServerResponse<ResponsePayload>;
	export type AxiosResponseType = ApiResponse<ResponsePayload>;
	export type ErrorResponseType = APIError<string, null>;
}

export namespace CancelSubscriptionMutation {
	export type Payload = CancelSubscriptionPayload;
	export interface ResponsePayload {
		subscription_uuid: string;
		cancel_at_period_end: boolean;
		current_period_end: string | null;
	}
	export type ServerResponseType = ServerResponse<ResponsePayload>;
	export type AxiosResponseType = ApiResponse<ResponsePayload>;
	export type ErrorResponseType = APIError<string, null>;
}

export namespace ResumeSubscriptionMutation {
	export interface ResponsePayload {
		subscription_uuid: string;
		cancel_at_period_end: boolean;
		auto_renew: boolean;
	}
	export type ServerResponseType = ServerResponse<ResponsePayload>;
	export type AxiosResponseType = ApiResponse<ResponsePayload>;
	export type ErrorResponseType = APIError<string, null>;
}

export namespace StartTrialMutation {
	export interface Payload {
		plan_id: number;
	}
	export interface ResponsePayload {
		subscription_uuid: string;
		plan_id: number;
		status: SubscriptionStatus;
		trial_ends_at: string | null;
	}
	export type ServerResponseType = ServerResponse<ResponsePayload>;
	export type AxiosResponseType = ApiResponse<ResponsePayload>;
	export type ErrorResponseType = APIError<string, null>;
}

export namespace UpgradePreviewQuery {
	export interface ResponsePayload {
		/** The prorated charge before tax. */
		amount_due: number;
		currency: string;
		/** Null while tax is off. */
		tax_amount: number | null;
		/** The real amount due today, tax included. */
		total: number;
		coupon?: PlanChangeCoupon | null;
	}
	export type ServerResponseType = ServerResponse<ResponsePayload>;
	export type AxiosResponseType = ApiResponse<ResponsePayload>;
	export interface ErrorDetails {
		reason?: string;
		current_interval?: string;
		target_interval?: string;
	}
	export type ErrorResponseType = APIError<string, ErrorDetails | null>;
}

export namespace UpgradeSubscriptionMutation {
	export interface Payload {
		plan_id: number;
		/** The client can open the bank's check (always true from the portal). */
		supports_authentication?: boolean;
	}
	export type ResponsePayload = PlanChangeResult;
	export type ServerResponseType = ServerResponse<ResponsePayload>;
	export type AxiosResponseType = ApiResponse<ResponsePayload>;
	export type ErrorResponseType = APIError<string, CheckoutErrors>;
}

export namespace DowngradePreviewQuery {
	export interface ResponsePayload {
		effective_at: string | null;
		over_limit_features: OverLimitFeature[];
		coupon?: PlanChangeCoupon | null;
		/** Only for a downgrade to the Free plan. */
		deletion_impact?: DowngradeDeletionImpact | null;
	}
	export type ServerResponseType = ServerResponse<ResponsePayload>;
	export type AxiosResponseType = ApiResponse<ResponsePayload>;
	export type ErrorResponseType = APIError<string, null>;
}

export namespace ScheduleDowngradeMutation {
	export interface Payload {
		plan_id: number;
		/**
		 * Required true by the backend for a downgrade to Free that deletes Spam
		 * or Archived conversations; the dialog sends it once the box is ticked.
		 */
		acknowledged_data_deletion?: boolean;
	}
	export interface ResponsePayload {
		subscription_uuid: string;
		scheduled_downgrade_plan_id: number | null;
		effective_at: string | null;
		over_limit_features: OverLimitFeature[];
	}
	export type ServerResponseType = ServerResponse<ResponsePayload>;
	export type AxiosResponseType = ApiResponse<ResponsePayload>;
	/** 422 `downgrade_over_limit` carries the over list (P4). */
	export type ErrorResponseType = APIError<
		string,
		DowngradeOverLimitErrors | { code?: string } | null
	>;
}

export namespace CancelScheduledDowngradeMutation {
	export interface ResponsePayload {
		subscription_uuid: string;
		scheduled_downgrade_plan_id: number | null;
	}
	export type ServerResponseType = ServerResponse<ResponsePayload>;
	export type AxiosResponseType = ApiResponse<ResponsePayload>;
	export type ErrorResponseType = APIError<string, null>;
}

export namespace SwitchCycleToAnnualMutation {
	export interface Payload {
		plan_id: number;
		/** The client can open the bank's check (always true from the portal). */
		supports_authentication?: boolean;
	}
	export type ResponsePayload = PlanChangeResult;
	export type ServerResponseType = ServerResponse<ResponsePayload>;
	export type AxiosResponseType = ApiResponse<ResponsePayload>;
	export type ErrorResponseType = APIError<string, CheckoutErrors>;
}

export namespace SwitchToAnnualPreviewQuery {
	export type ResponsePayload = UpgradePreviewQuery.ResponsePayload;
	export type ServerResponseType = ServerResponse<ResponsePayload>;
	export type AxiosResponseType = ApiResponse<ResponsePayload>;
	export type ErrorResponseType = APIError<string, null>;
}

export namespace SwitchToMonthlyPreviewQuery {
	export interface ResponsePayload {
		effective_at: string | null;
		coupon?: PlanChangeCoupon | null;
	}
	export type ServerResponseType = ServerResponse<ResponsePayload>;
	export type AxiosResponseType = ApiResponse<ResponsePayload>;
	export type ErrorResponseType = APIError<string, null>;
}

export namespace CompletePendingPlanChangeMutation {
	export type ResponsePayload = PlanChangeResult;
	export type ServerResponseType = ServerResponse<ResponsePayload>;
	export type AxiosResponseType = ApiResponse<ResponsePayload>;
	export type ErrorResponseType = APIError<string, CheckoutErrors>;
}

export namespace ScheduleCycleSwitchToMonthlyMutation {
	export interface Payload {
		plan_id: number;
	}
	export interface ResponsePayload {
		subscription_uuid: string;
		scheduled_downgrade_plan_id: number | null;
		effective_at: string | null;
	}
	export type ServerResponseType = ServerResponse<ResponsePayload>;
	export type AxiosResponseType = ApiResponse<ResponsePayload>;
	/** 422 `downgrade_over_limit` carries the over list (P4). */
	export type ErrorResponseType = APIError<
		string,
		DowngradeOverLimitErrors | { code?: string } | null
	>;
}

export namespace CancelScheduledCycleSwitchMutation {
	export interface ResponsePayload {
		subscription_uuid: string;
		scheduled_downgrade_plan_id: number | null;
	}
	export type ServerResponseType = ServerResponse<ResponsePayload>;
	export type AxiosResponseType = ApiResponse<ResponsePayload>;
	export type ErrorResponseType = APIError<string, null>;
}
