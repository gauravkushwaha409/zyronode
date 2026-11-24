import type { APIError } from "@package/api-client";
import { useMutation } from "@package/query";
import { CONFIG } from "@/config";
import { billingApiService } from "../../services";
import type {
	SubscriptionAxiosResponse,
	UpdateSubscriptionPayload,
} from "../../types";

export function useUpdateSubscriptionMutation(organizationId: string) {
	return useMutation<
		SubscriptionAxiosResponse,
		APIError,
		UpdateSubscriptionPayload
	>((payload) => billingApiService.updateSubscription(organizationId, payload), {
		invalidateKeys: [
			CONFIG.QUERY_KEY.ORGANIZATION.SUBSCRIPTION(organizationId),
			CONFIG.QUERY_KEY.ORGANIZATION.MY,
		],
	});
}
