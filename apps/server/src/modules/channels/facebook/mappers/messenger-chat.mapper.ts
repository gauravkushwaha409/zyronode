import { textToHtml } from "@/modules/channels/message-text";
import type {
	FacebookChat,
	FacebookMessage,
} from "../services/facebook-graph.client";
import type { MessengerMessage } from "../services/messenger-chat.service";
import type { MessengerEvent } from "../types/messenger-webhook.types";

/** Facebook's file links stop working after a while, so only the kind is kept. */
function attachmentLabel(
	attachment: NonNullable<FacebookMessage["attachments"]>["data"][number],
): string {
	if (attachment.image_data) {
		return attachment.image_data.render_as_sticker ? "[Sticker]" : "[Image]";
	}
	if (attachment.video_data) return "[Video]";
	return attachment.name ? `[File: ${attachment.name}]` : "[Attachment]";
}

const WEBHOOK_ATTACHMENT_LABELS: Record<string, string> = {
	image: "[Image]",
	sticker: "[Sticker]",
	video: "[Video]",
	audio: "[Voice message]",
	file: "[File]",
};

function toContent(text: string | undefined, attachments: string[]): string {
	const parts = [...(text ? [text] : []), ...attachments];
	return textToHtml(parts.join("\n") || "[Unsupported message]");
}

/** Events describe attachments in another way than the list of chats does. */
export function toWebhookContent({
	text,
	attachments = [],
}: NonNullable<MessengerEvent["message"]>): string {
	return toContent(
		text,
		attachments
			// A link in the text also comes as an attachment.
			.filter(({ type }) => !(text && type === "fallback"))
			.map(({ type }) => WEBHOOK_ATTACHMENT_LABELS[type] ?? "[Attachment]"),
	);
}

/** Oldest first. */
export function toMessageRows(
	chat: FacebookChat,
	pageId: string,
): MessengerMessage[] {
	let previous = 0;
	return [...(chat.messages?.data ?? [])]
		.reverse()
		.map((message) => ({
			message,
			time: new Date(message.created_time).getTime(),
		}))
		.sort((a, b) => a.time - b.time)
		.map(({ message, time }) => {
			// Facebook's times have no milliseconds. Keep the order of messages
			// that were sent in the same second.
			previous = Math.max(time, previous + 1);
			return {
				externalId: message.id,
				senderType: message.from?.id === pageId ? "AGENT" : "VISITOR",
				content: toContent(
					message.message,
					(message.attachments?.data ?? []).map(attachmentLabel),
				),
				createdAt: new Date(previous),
			};
		});
}
