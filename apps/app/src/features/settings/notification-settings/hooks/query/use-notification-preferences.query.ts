import { useQuery } from "@package/query";
import { CONFIG } from "@/config";
import { notificationSettingsApiService } from "../../services";
import type {
	NotificationSettingsAxiosResponse,
	NotificationSettingsErrorResponse,
} from "../../types";

export function useNotificationPreferencesQuery() {
	return useQuery<
		NotificationSettingsAxiosResponse,
		NotificationSettingsErrorResponse
	>(
		CONFIG.QUERY_KEY.NOTIFICATIONS.PREFERENCES,
		() => notificationSettingsApiService.getPreferences(),
		{},
	);
}
