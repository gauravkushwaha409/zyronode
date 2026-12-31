export namespace MessengerChat {
	/** A normalized Messenger message, ready to save as a conversation message. */
	export interface Message {
		/** Facebook's id. A message with a known id is not saved again. */
		externalId: string;
		senderType: "VISITOR" | "AGENT";
		/** HTML that is safe to show. */
		content: string;
		createdAt: Date;
		replyToId?: string;
	}
}
