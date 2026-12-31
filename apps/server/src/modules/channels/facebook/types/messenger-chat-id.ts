/**
 * `Conversation.externalId` of a Messenger chat. It is not Facebook's own chat
 * id, because new messages name only the Page and the customer.
 */
export function messengerChatId(pageId: string, customerId: string): string {
	return `messenger:${pageId}:${customerId}`;
}

export function parseMessengerChatId(chatId: string) {
	const [, pageId, customerId] = chatId.split(":");
	return { pageId, customerId };
}
