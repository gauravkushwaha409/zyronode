import { useMutation } from "@package/query";
import { ADMIN_QUERY_KEY } from "@/config/admin-api";
import { subscriptionService } from "../../services/subscription-service";
import type {
	SubscriptionPayload,
	SubscriptionResponse,
	SubscriptionsError,
} from "../../types/subscription.types";

export function useSubscriptionMutation(subscriptionId?: string) {
	return useMutation<
		SubscriptionResponse,
		SubscriptionsError,
		SubscriptionPayload
	>(
		(payload) =>
			subscriptionId
				? subscriptionService.update(subscriptionId, payload)
				: subscriptionService.create(payload),
		{ invalidateKeys: [ADMIN_QUERY_KEY.PLANS.LIST] },
	);
}
