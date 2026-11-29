import { useQuery } from "@package/query";
import { ADMIN_QUERY_KEY } from "@/config/admin-api";
import { stripeCatalogService } from "../services/stripe-catalog.service";
import type { StripeCatalog } from "../types";

export function useStripeProductsQuery() {
	return useQuery<StripeCatalog.ProductsResponse, StripeCatalog.StripeError>(
		[...ADMIN_QUERY_KEY.STRIPE.PRODUCTS],
		() => stripeCatalogService.listProducts(),
	);
}

export function useStripePricesQuery() {
	return useQuery<StripeCatalog.PricesResponse, StripeCatalog.StripeError>(
		[...ADMIN_QUERY_KEY.STRIPE.PRICES],
		() => stripeCatalogService.listPrices(),
	);
}
