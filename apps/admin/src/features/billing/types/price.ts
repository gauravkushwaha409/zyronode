import type { ApiResponse } from "@package/api-client";

export interface Price {
	id: string;
	product: string | { id: string; name?: string; deleted?: boolean };
	unit_amount: number | null;
	currency: string;
	recurring: { interval: string; interval_count: number } | null;
	type: "one_time" | "recurring";
	active: boolean;
	nickname: string | null;
	created: number;
	livemode: boolean;
}

export type PricesResponse = ApiResponse<Price[]>;
export type PriceResponse = ApiResponse<Price>;
export type PricePayload = {
	product: string;
	currency: string;
	unit_amount: number;
	recurring?: { interval: "month" | "year"; interval_count?: number };
};
