import type { APIError, ApiResponse } from "@package/api-client";

export namespace StripeCatalog {
	export interface Product {
		id: string;
		name: string;
		description: string | null;
		active: boolean;
		created: number;
		livemode: boolean;
		unit_label?: string | null;
	}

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

	export type ProductsResponse = ApiResponse<Product[]>;
	export type PricesResponse = ApiResponse<Price[]>;
	export type ProductResponse = ApiResponse<Product>;
	export type PriceResponse = ApiResponse<Price>;
	export type ProductPayload = { name: string; description?: string; active?: boolean };
	export type PricePayload = {
		product: string;
		currency: string;
		unit_amount: number;
		recurring?: { interval: "month" | "year"; interval_count?: number };
	};
	export type StripeError = APIError;
}
