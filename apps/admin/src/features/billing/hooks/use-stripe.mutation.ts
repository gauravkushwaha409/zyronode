import { useMutation } from "@package/query";
import { ADMIN_QUERY_KEY } from "@/config/admin-api";
import type {
	PriceService,
	ProductService,
} from "../services/stripe-catalog.service";
import { stripeCatalogService } from "../services/stripe-catalog.service";
import type { StripeError } from "../types/mutation";

export function useCreateProductMutation() {
	return useMutation<unknown, StripeError, ProductService.CreatePayload>(
		(payload) => stripeCatalogService.createProduct(payload),
		{
			invalidateKeys: [ADMIN_QUERY_KEY.STRIPE.PRODUCTS],
		},
	);
}

export function useUpdateProductMutation() {
	return useMutation<
		unknown,
		StripeError,
		{ id: string; payload: Partial<ProductService.UpdatePayload> }
	>(({ id, payload }) => stripeCatalogService.updateProduct(id, payload), {
		invalidateKeys: [ADMIN_QUERY_KEY.STRIPE.PRODUCTS],
	});
}

export function useArchiveProductMutation() {
	return useMutation<unknown, StripeError, string>(
		(id) => stripeCatalogService.archiveProduct(id),
		{
			invalidateKeys: [ADMIN_QUERY_KEY.STRIPE.PRODUCTS],
		},
	);
}

export function useCreatePriceMutation() {
	return useMutation<unknown, StripeError, PriceService.CreatePayload>(
		(payload) => stripeCatalogService.createPrice(payload),
		{
			invalidateKeys: [
				ADMIN_QUERY_KEY.STRIPE.PRODUCTS,
				ADMIN_QUERY_KEY.STRIPE.PRICES,
			],
		},
	);
}

export function useUpdatePriceMutation() {
	return useMutation<
		unknown,
		StripeError,
		{ id: string; payload: PriceService.UpdatePayload }
	>(({ id, payload }) => stripeCatalogService.updatePrice(id, payload), {
		invalidateKeys: [
			ADMIN_QUERY_KEY.STRIPE.PRODUCTS,
			ADMIN_QUERY_KEY.STRIPE.PRICES,
		],
	});
}

export function useArchivePriceMutation() {
	return useMutation<unknown, StripeError, string>(
		(id) => stripeCatalogService.archivePrice(id),
		{
			invalidateKeys: [
				ADMIN_QUERY_KEY.STRIPE.PRODUCTS,
				ADMIN_QUERY_KEY.STRIPE.PRICES,
			],
		},
	);
}
