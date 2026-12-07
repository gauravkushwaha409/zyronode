import { useMutation, useQuery } from "@package/query";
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

export function useStripePriceQuery(priceId: string) {
	return useQuery<StripeCatalog.PriceResponse, StripeCatalog.StripeError>(
		[...ADMIN_QUERY_KEY.STRIPE.PRICES, priceId],
		() => stripeCatalogService.getPrice(priceId),
		undefined,
		{ enabled: !!priceId },
	);
}

export function useStripeCatalogMutation() {
	return useMutation<
		unknown,
		StripeCatalog.StripeError,
		{
			action:
				| "createProduct"
				| "updateProduct"
				| "archiveProduct"
				| "createPrice"
				| "updatePrice"
				| "archivePrice";
			id?: string;
			payload?: any;
		}
	>(
		({
			action,
			id,
			payload,
		}: {
			action:
				| "createProduct"
				| "updateProduct"
				| "archiveProduct"
				| "createPrice"
				| "updatePrice"
				| "archivePrice";
			id?: string;
			payload?: any;
		}) => {
			if (action === "createProduct")
				return stripeCatalogService.createProduct(payload);
			if (action === "updateProduct")
				return stripeCatalogService.updateProduct(id as string, payload);
			if (action === "archiveProduct")
				return stripeCatalogService.archiveProduct(id as string);
			if (action === "createPrice")
				return stripeCatalogService.createPrice(payload);
			if (action === "updatePrice")
				return stripeCatalogService.updatePrice(id as string, payload);
			return stripeCatalogService.archivePrice(id as string);
		},
		{
			invalidateKeys: [
				ADMIN_QUERY_KEY.STRIPE.PRODUCTS,
				ADMIN_QUERY_KEY.STRIPE.PRICES,
			],
		},
	);
}
