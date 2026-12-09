import { BaseAPIService } from "@package/api-client";
import { ADMIN_ENDPOINTS } from "@/config/admin-api";
import { apiClient } from "@/lib/api-client";
import type {
	Price,
	PriceResponse,
	PricesResponse,
} from "../types/price";
import type {
	Product,
	ProductsResponse,
} from "../types/product";

export namespace ProductService {
	export interface CreatePayload {
		name: string;
		description?: string;
		active?: boolean;
	}

	export interface UpdatePayload {
		name?: string;
		description?: string;
		active?: boolean;
	}
}

export namespace PriceService {
	export interface CreatePayload {
		product: string;
		currency: string;
		unit_amount: number;
		recurring?: {
			interval: "month" | "year";
			interval_count?: number;
		};
	}

	export interface UpdatePayload {
		nickname?: string;
		active?: boolean;
	}
}

class StripeCatalogService extends BaseAPIService {
	listProducts() {
		return super.get<Product[], ProductsResponse>(
			ADMIN_ENDPOINTS.STRIPE.PRODUCTS,
		);
	}

	listPrices() {
		return super.get<Price[], PricesResponse>(
			ADMIN_ENDPOINTS.STRIPE.PRICES,
		);
	}

	getPrice(id: string) {
		return super.get<Price, PriceResponse>(
			ADMIN_ENDPOINTS.STRIPE.PRICE(id),
		);
	}

	createProduct(payload: ProductService.CreatePayload) {
		return super.post(
			ADMIN_ENDPOINTS.STRIPE.PRODUCTS,
			payload,
		) as Promise<ProductsResponse>;
	}

	updateProduct(id: string, payload: ProductService.UpdatePayload) {
		return super.patch<ProductService.UpdatePayload>(
			ADMIN_ENDPOINTS.STRIPE.PRODUCT(id),
			payload,
		) as Promise<ProductsResponse>;
	}

	archiveProduct(id: string) {
		return super.delete(
			ADMIN_ENDPOINTS.STRIPE.PRODUCT(id),
		) as Promise<ProductsResponse>;
	}

	createPrice(payload: PriceService.CreatePayload) {
		return super.post(
			ADMIN_ENDPOINTS.STRIPE.PRICES,
			payload,
		) as Promise<PricesResponse>;
	}

	updatePrice(id: string, payload: PriceService.UpdatePayload) {
		return super.patch<PriceService.UpdatePayload>(
			ADMIN_ENDPOINTS.STRIPE.PRICE(id),
			payload,
		) as Promise<PricesResponse>;
	}

	archivePrice(id: string) {
		return super.delete(
			ADMIN_ENDPOINTS.STRIPE.PRICE(id),
		) as Promise<PricesResponse>;
	}
}

export const stripeCatalogService = new StripeCatalogService(apiClient);
