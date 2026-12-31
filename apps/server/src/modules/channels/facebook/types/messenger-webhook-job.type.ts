import type { MessengerWebhook } from "./messenger-webhook.types";

export namespace MessengerWebhookJob {
	/** A job payload for processing a single Messenger webhook event. */
	export interface EventJob {
		pageId: string;
		event: MessengerWebhook.Event;
	}
}
