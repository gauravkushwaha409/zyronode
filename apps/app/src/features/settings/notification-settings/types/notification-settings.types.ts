import type {
	APIError,
	ApiResponse,
	ServerResponse,
} from "@package/api-client";

export interface NotificationPreferenceItem {
	notification_type: string;
	in_app_enabled: boolean;
	/** Browser (web push / desktop popup) delivery for this event. */
	push_enabled: boolean;
	/**
	 * The sound this user picked for the event: `null` follows the workspace
	 * default, a built-in key (`chime`, `ping`, ...) or a custom sound uuid.
	 */
	sound: string | null;
}

export interface DndState {
	enabled: boolean;
	until: string | null;
	duration_minutes: number | null;
}

export interface EmailPreferences {
	assigned_unread: boolean;
	daily_summary: boolean;
}

export interface NotificationSettings {
	preferences: NotificationPreferenceItem[];
	desktop_notifications_enabled: boolean;
	dnd: DndState;
	/** Master volume for in-app alert tones, 0-100. */
	sound_volume: number;
	email: EmailPreferences;
}

export type NotificationSettingsServerResponse =
	ServerResponse<NotificationSettings>;
export type NotificationSettingsAxiosResponse =
	ApiResponse<NotificationSettings>;
export type NotificationSettingsErrorResponse = APIError<string, null>;

/** A preference being saved: browser and sound keep their stored value when omitted. */
export type NotificationPreferenceUpdateItem = Pick<
	NotificationPreferenceItem,
	"notification_type" | "in_app_enabled"
> &
	Partial<Pick<NotificationPreferenceItem, "push_enabled" | "sound">>;

export namespace UpdateNotificationSettingsMutation {
	export interface UpdateNotificationSettingsMutationPayload {
		preferences: NotificationPreferenceUpdateItem[];
		desktop_notifications_enabled: boolean;
		dnd: { enabled: boolean; duration_minutes: number | null };
		/** Omitted keeps the stored value. */
		sound_volume?: number;
		/** Omitted keeps the stored value. */
		email?: EmailPreferences;
	}
	export type UpdateNotificationSettingsMutationServerResponse =
		ServerResponse<NotificationSettings>;
	export type UpdateNotificationSettingsMutationAxiosResponse =
		ApiResponse<NotificationSettings>;
	export type UpdateNotificationSettingsMutationErrorResponse = APIError<
		string,
		null
	>;
}
