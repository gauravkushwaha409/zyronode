const HTML_ESCAPES: Record<string, string> = {
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	'"': "&quot;",
	"'": "&#39;",
};

const HTML_ENTITIES: Record<string, string> = {
	"&nbsp;": " ",
	...Object.fromEntries(
		Object.entries(HTML_ESCAPES).map(([character, entity]) => [
			entity,
			character,
		]),
	),
};

/**
 * Other platforms send plain text, but the inbox shows `Message.content` as
 * HTML. Without this, a customer could run code in the agent's browser.
 */
export function textToHtml(text: string): string {
	return text
		.replace(/[&<>"']/g, (character) => HTML_ESCAPES[character])
		.replace(/\r?\n/g, "<br>");
}

/**
 * The text of a message from the inbox editor, for platforms that have no
 * formatting. The result is plain text, so it is not safe to show as HTML.
 */
export function htmlToText(html: string): string {
	return html
		.replace(/<li\b[^>]*>/gi, "- ")
		.replace(/<br\b[^>]*>|<\/(?:p|div|li|h[1-6])>/gi, "\n")
		.replace(/<[^>]*>/g, "")
		.replace(/&(?:nbsp|amp|lt|gt|quot|#39);/g, (entity) => HTML_ENTITIES[entity])
		.replace(/\n{3,}/g, "\n\n")
		.trim();
}
