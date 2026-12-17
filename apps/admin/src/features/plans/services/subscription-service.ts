import { BaseAPIService } from "@package/api-client";
import { ADMIN_ENDPOINTS } from "@/config/admin-api";
import { apiClient } from "@/lib/api-client";
import type {
	Subscription,
	SubscriptionPayload,
	SubscriptionResponse,
	SubscriptionsResponse,
	UpdateBillingSettingsPayload,
} from "../types/subscription.types";

class SubscriptionService extends BaseAPIService {
	list() {
		return super.get<{ items: Subscription[] }, SubscriptionsResponse>(
			ADMIN_ENDPOINTS.PLANS.LIST,
		);
	}

	create(payload: SubscriptionPayload) {
		return super.post<Subscription, SubscriptionResponse>(
			ADMIN_ENDPOINTS.PLANS.CREATE,
			payload,
		);
	}

	update(subscriptionId: string, payload: Partial<SubscriptionPayload>) {
		return super.patch<Partial<SubscriptionPayload>>(
			ADMIN_ENDPOINTS.PLANS.UPDATE(subscriptionId),
			payload,
		) as Promise<SubscriptionResponse>;
	}

	updateBillingSettings(payload: UpdateBillingSettingsPayload) {
		return super.patch<UpdateBillingSettingsPayload>(
			ADMIN_ENDPOINTS.PLANS.BILLING_SETTINGS,
			payload,
		);
	}
}

export const subscriptionService = new SubscriptionService(apiClient);
