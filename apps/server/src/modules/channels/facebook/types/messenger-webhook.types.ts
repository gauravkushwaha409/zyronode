/** The events that we use. They must also be selected in the Meta dashboard. */
export const MESSENGER_WEBHOOK_FIELDS = [
	"messages",
	"message_echoes",
	"message_edits",
	"message_deliveries",
	"message_reads",
	"message_reactions",
	"messaging_postbacks",
	"messaging_referrals",
	"messaging_policy_enforcement",
	"standby",
] as const;

/** Where the customer came from, such as an ad or an m.me link. */
export interface MessengerReferral {
	source?: string;
	type?: string;
	ref?: string;
	ad_id?: string;
}

/** One event. It has only one of the parts from `message` on. */
export interface MessengerEvent {
	/** The customer, or the Page in an echo. */
	sender?: { id?: string };
	/** The Page, or the customer in an echo. */
	recipient?: { id?: string };
	/** Milliseconds. A string in some events. */
	timestamp?: number | string;
	message?: {
		mid: string;
		text?: string;
		attachments?: { type: string }[];
		reply_to?: { mid?: string };
		referral?: MessengerReferral;
		/** The Page sent it, from any app or from Facebook's own inbox. */
		is_echo?: boolean;
		app_id?: number | string;
	};
	message_edit?: { mid: string; text?: string };
	delivery?: { mids?: string[]; watermark: number };
	read?: { watermark: number };
	reaction?: { mid: string; action: string; emoji?: string };
	postback?: { mid?: string; title?: string; referral?: MessengerReferral };
	referral?: MessengerReferral;
	policy_enforcement?: { action?: string; reason?: string };
}

/** The body of one request. Facebook can put many events in it. */
export interface MessengerWebhookBody {
	object?: string;
	entry?: {
		/** The Page. */
		id: string;
		messaging?: MessengerEvent[];
		/** Events of chats that another app controls at the moment. */
		standby?: MessengerEvent[];
	}[];
}
