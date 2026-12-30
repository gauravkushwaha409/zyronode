import type { IconName } from "@package/icons";

/** The icon of the platform a conversation came from. */
export function getChannelIcon(channel: string | null): IconName {
	switch (channel) {
		case "whatsapp":
			return "whatsapp";
		case "messenger":
			return "messenger";
		default:
			return "browser";
	}
}
