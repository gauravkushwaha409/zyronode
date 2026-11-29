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
		created: number;
		livemode: boolean;
	}

	export type ProductsResponse = ApiResponse<{ items: Product[] }>;
	export type PricesResponse = ApiResponse<{ items: Price[] }>;
	export type StripeError = APIError;
}
