import type { APIError } from "@package/api-client";

export interface CreateProductPayload {
	name: string;
	description?: string;
	active?: boolean;
}

export interface UpdateProductPayload {
	name?: string;
	description?: string;
	active?: boolean;
}

export type ArchiveProductPayload = {};

export interface CreatePricePayload {
	product: string;
	currency: string;
	unit_amount: number;
	recurring?: { interval: "month" | "year"; interval_count?: number };
}

export interface UpdatePricePayload {
	nickname?: string;
	active?: boolean;
}

export type ArchivePricePayload = {};

export type StripeError = APIError;
