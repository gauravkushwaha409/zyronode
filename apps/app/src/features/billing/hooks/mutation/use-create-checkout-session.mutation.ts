import type { APIError } from "@package/api-client";
import { useMutation } from "@package/query";
import { billingApiService } from "../../services";
import type {
	CheckoutSessionAxiosResponse,
	CreateCheckoutSessionPayload,
} from "../../types";

export function useCreateCheckoutSessionMutation(organizationId: string) {
	return useMutation<
		CheckoutSessionAxiosResponse,
		APIError,
		CreateCheckoutSessionPayload
	>((payload) =>
		billingApiService.createCheckoutSession(organizationId, payload),
	);
}
