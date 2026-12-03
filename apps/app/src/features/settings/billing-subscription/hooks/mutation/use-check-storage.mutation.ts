import { useMutation } from "@package/query";
import { billingSubscriptionApiService } from "../../services/billing-subscription-api.services";
import type { CheckStorageMutation } from "../../types/usage.types";

/**
 * Asks whether `size_bytes` more fit in workspace storage, before an upload.
 * Read-only. No toast here: the caller decides what a refusal means.
 */
export function useCheckStorageMutation() {
	return useMutation<
		CheckStorageMutation.AxiosResponseType,
		CheckStorageMutation.ErrorResponseType,
		CheckStorageMutation.Payload
	>((payload) => billingSubscriptionApiService.checkStorage(payload));
}
