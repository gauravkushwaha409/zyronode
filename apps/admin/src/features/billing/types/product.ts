import type { ApiResponse } from "@package/api-client";

export interface Product {
	id: string;
	name: string;
	description: string | null;
	active: boolean;
	created: number;
	livemode: boolean;
	unit_label?: string | null;
}

export type ProductsResponse = ApiResponse<Product[]>;
export type ProductResponse = ApiResponse<Product>;
export type ProductPayload = {
	name: string;
	description?: string;
	active?: boolean;
};
