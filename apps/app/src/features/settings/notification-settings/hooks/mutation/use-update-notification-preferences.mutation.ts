import { useMutation } from "@package/query";
import { toast } from "@package/ui";
import { CONFIG } from "@/config";
import { notificationSettingsApiService } from "../../services";
import type { UpdateNotificationSettingsMutation } from "../../types";

export function useUpdateNotificationPreferencesMutation() {
	return useMutation<
		UpdateNotificationSettingsMutation.UpdateNotificationSettingsMutationAxiosResponse,
		UpdateNotificationSettingsMutation.UpdateNotificationSettingsMutationErrorResponse,
		UpdateNotificationSettingsMutation.UpdateNotificationSettingsMutationPayload
	>((payload) => notificationSettingsApiService.updatePreferences(payload), {
		invalidateKeys: [CONFIG.QUERY_KEY.NOTIFICATIONS.PREFERENCES],
		onSuccess: () => toast.success("Notification settings updated"),
		onError: (error) =>
			toast.error(
				error?.response?.data?.error ??
					"We could not apply this notification setting. Please try again.",
			),
	});
}
