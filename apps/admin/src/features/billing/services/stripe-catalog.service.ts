import { BaseAPIService } from "@package/api-client";
import { ADMIN_ENDPOINTS } from "@/config/admin-api";
import { apiClient } from "@/lib/api-client";
import type { StripeCatalog } from "../types";

class StripeCatalogService extends BaseAPIService {
	listProducts() {
		return super.get<
			{ items: StripeCatalog.Product[] },
			StripeCatalog.ProductsResponse
		>(ADMIN_ENDPOINTS.STRIPE.PRODUCTS);
	}

	listPrices() {
		return super.get<
			{ items: StripeCatalog.Price[] },
			StripeCatalog.PricesResponse
		>(ADMIN_ENDPOINTS.STRIPE.PRICES);
	}
}

export const stripeCatalogService = new StripeCatalogService(apiClient);
