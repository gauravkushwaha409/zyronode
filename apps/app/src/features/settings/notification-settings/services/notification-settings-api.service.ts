import { BaseAPIService } from "@package/api-client";
import { CONFIG } from "@/config";
import { mockBillingHttp } from "@/features/settings/billing-subscription/services/mock-billing-http";
import type {
	NotificationSettingsAxiosResponse,
	NotificationSettingsServerResponse,
	UpdateNotificationSettingsMutation,
} from "../types";

class NotificationSettingsApiService extends BaseAPIService {
	async getPreferences() {
		return super.get<
			NotificationSettingsServerResponse["data"],
			NotificationSettingsAxiosResponse
		>(CONFIG.ENDPOINTS.NOTIFICATIONS.PREFERENCES);
	}

	async updatePreferences(
		payload: UpdateNotificationSettingsMutation.UpdateNotificationSettingsMutationPayload,
	) {
		return super.put<UpdateNotificationSettingsMutation.UpdateNotificationSettingsMutationPayload>(
			CONFIG.ENDPOINTS.NOTIFICATIONS.PREFERENCES,
			payload,
		);
	}
}

export const notificationSettingsApiService =
	new NotificationSettingsApiService(mockBillingHttp);
