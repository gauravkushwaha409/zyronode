import type { FacebookChat, FacebookMessage } from "./facebook-graph.client";

const HTML_ESCAPES: Record<string, string> = {
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	'"': "&quot;",
	"'": "&#39;",
};

/**
 * Messenger sends plain text, but the inbox shows `Message.content` as HTML.
 * Without this, a customer could run code in the agent's browser.
 */
function textToHtml(text: string): string {
	return text
		.replace(/[&<>"']/g, (character) => HTML_ESCAPES[character])
		.replace(/\r?\n/g, "<br>");
}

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

function toContent(message: FacebookMessage): string {
	const parts = (message.attachments?.data ?? []).map(attachmentLabel);
	if (message.message) parts.unshift(message.message);
	return textToHtml(parts.join("\n") || "[Unsupported message]");
}

/** The messages of a chat as rows for `Message`, oldest first. */
export function toMessageRows(chat: FacebookChat, pageId: string) {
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
				senderType:
					message.from?.id === pageId ? ("AGENT" as const) : ("VISITOR" as const),
				content: toContent(message),
				createdAt: new Date(previous),
			};
		});
}
