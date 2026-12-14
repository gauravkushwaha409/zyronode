import { useMutation, useQuery } from "@package/query";
import { ADMIN_QUERY_KEY } from "@/config/admin-api";
import { subscriptionService } from "../services/subscription-service";
import type {
	SubscriptionPayload,
	SubscriptionResponse,
	SubscriptionsError,
	SubscriptionsResponse,
} from "../types/subscription.types";

export function useSubscriptionsQuery() {
	return useQuery<SubscriptionsResponse, SubscriptionsError>(
		[...ADMIN_QUERY_KEY.PLANS.LIST],
		() => subscriptionService.list(),
	);
}

export function useCreateSubscriptionMutation() {
	return useMutation<
		SubscriptionResponse,
		SubscriptionsError,
		SubscriptionPayload
	>((payload) => subscriptionService.create(payload), {
		invalidateKeys: [ADMIN_QUERY_KEY.PLANS.LIST],
	});
}

export function useUpdateSubscriptionMutation(subscriptionId: string) {
	return useMutation<
		SubscriptionResponse,
		SubscriptionsError,
		Partial<SubscriptionPayload>
	>((payload) => subscriptionService.update(subscriptionId, payload), {
		invalidateKeys: [ADMIN_QUERY_KEY.PLANS.LIST],
	});
}
