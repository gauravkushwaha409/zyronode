import { BaseAPIService } from "@package/api-client";
import { ADMIN_ENDPOINTS } from "@/config/admin-api";
import { apiClient } from "@/lib/api-client";
import type { StripeCatalog } from "../types";

class StripeCatalogService extends BaseAPIService {
	listProducts() {
		return super.get<StripeCatalog.Product[], StripeCatalog.ProductsResponse>(
			ADMIN_ENDPOINTS.STRIPE.PRODUCTS,
		);
	}

	listPrices() {
		return super.get<StripeCatalog.Price[], StripeCatalog.PricesResponse>(
			ADMIN_ENDPOINTS.STRIPE.PRICES,
		);
	}

	getPrice(id: string) {
		return super.get<StripeCatalog.Price, StripeCatalog.PriceResponse>(
			ADMIN_ENDPOINTS.STRIPE.PRICE(id),
		);
	}

	createProduct(payload: StripeCatalog.ProductPayload) {
		return super.post<any, any>(
			ADMIN_ENDPOINTS.STRIPE.PRODUCTS,
			payload,
		) as Promise<StripeCatalog.ProductsResponse>;
	}

	updateProduct(id: string, payload: Partial<StripeCatalog.ProductPayload>) {
		return super.patch<Partial<StripeCatalog.ProductPayload>>(
			ADMIN_ENDPOINTS.STRIPE.PRODUCT(id),
			payload,
		) as Promise<StripeCatalog.ProductsResponse>;
	}

	archiveProduct(id: string) {
		return super.delete(
			ADMIN_ENDPOINTS.STRIPE.PRODUCT(id),
		) as Promise<StripeCatalog.ProductsResponse>;
	}

	createPrice(payload: StripeCatalog.PricePayload) {
		return super.post<any, any>(
			ADMIN_ENDPOINTS.STRIPE.PRICES,
			payload,
		) as Promise<StripeCatalog.PricesResponse>;
	}

	updatePrice(id: string, payload: { active: boolean }) {
		return super.patch<{ active: boolean }>(
			ADMIN_ENDPOINTS.STRIPE.PRICE(id),
			payload,
		) as Promise<StripeCatalog.PricesResponse>;
	}

	archivePrice(id: string) {
		return super.delete(
			ADMIN_ENDPOINTS.STRIPE.PRICE(id),
		) as Promise<StripeCatalog.PricesResponse>;
	}
}

export const stripeCatalogService = new StripeCatalogService(apiClient);
