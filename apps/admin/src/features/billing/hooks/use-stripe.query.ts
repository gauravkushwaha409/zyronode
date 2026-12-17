import { useQuery } from "@package/query";
import { ADMIN_QUERY_KEY } from "@/config/admin-api";
import { stripeCatalogService } from "../services/stripe-catalog.service";
import type { StripeError } from "../types/mutation";
import type { PriceResponse, PricesResponse } from "../types/price";
import type { ProductsResponse } from "../types/product";

export function useStripeProductsQuery() {
	return useQuery<ProductsResponse, StripeError>(
		[...ADMIN_QUERY_KEY.STRIPE.PRODUCTS],
		() => stripeCatalogService.listProducts(),
	);
}

export function useStripePricesQuery() {
	return useQuery<PricesResponse, StripeError>(
		[...ADMIN_QUERY_KEY.STRIPE.PRICES],
		() => stripeCatalogService.listPrices(),
	);
}

export function useStripePriceQuery(
	priceId: string,
	options?: { enabled?: boolean },
) {
	return useQuery<PriceResponse, StripeError>(
		[...ADMIN_QUERY_KEY.STRIPE.PRICES, priceId],
		() => stripeCatalogService.getPrice(priceId),
		undefined,
		{ enabled: !!priceId && (options?.enabled ?? true) },
	);
}
