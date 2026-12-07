import type {
	APIError,
	ApiResponse,
	ServerResponse,
} from "@package/api-client";

export interface BillingPlanLimit {
	feature_key: string;
	limit_value: number | null;
	is_unlimited: boolean;
}

export interface BillingPlan {
	id: number;
	uuid: string;
	name: string;
	slug: string;
	price: number;
	currency: string;
	interval: "monthly" | "annually";
	is_active: boolean;
	features: string[];
	is_contact_sales: boolean;
	has_active_stripe_price: boolean;
	limits: BillingPlanLimit[];
	/** None means unlimited/platform default -- same convention as every
	 * other optional plan limit (CI-405). */
	ai_token_allowance: number | null;
	/** The Super Admin's free-trial switch, the same on both rows of the plan
	 * family. Missing (an older backend) means false. */
	trial_enabled?: boolean;
}

/** A plan as the workspace sees it: `can_purchase` is the backend's answer
 * to "may this workspace buy this plan through checkout now". */
export interface WorkspaceBillingPlan extends BillingPlan {
	can_purchase: boolean;
	/** The platform's one trial length, in days. */
	trial_days?: number | null;
}

export namespace WorkspacePlanListQuery {
	export type ServerResponseType = ServerResponse<WorkspaceBillingPlan[]>;
	export type AxiosResponseType = ApiResponse<WorkspaceBillingPlan[]>;
	export type ErrorResponseType = APIError<string, null>;
}

export namespace PlanListQuery {
	export type ServerResponseType = ServerResponse<BillingPlan[]>;
	export type AxiosResponseType = ApiResponse<BillingPlan[]>;
	export type ErrorResponseType = APIError<string, null>;
}
