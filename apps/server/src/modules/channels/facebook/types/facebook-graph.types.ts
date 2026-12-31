export namespace FacebookGraph {
	/** A Facebook Page that an organization has connected. */
	export interface Page {
		id: string;
		name: string;
		access_token: string;
	}

	/** A message returned by the Graph API. */
	export interface Message {
		id: string;
		/** Such as 2026-12-30T10:00:00+0000. */
		created_time: string;
		from?: { id: string };
		message?: string;
		attachments?: {
			data: {
				name?: string;
				image_data?: { render_as_sticker?: boolean };
				video_data?: object;
			}[];
		};
	}

	/** A chat (conversation) returned by the Graph API. */
	export interface Chat {
		id: string;
		participants?: { data: { id: string; name?: string }[] };
		/** Newest first. */
		messages?: { data: Message[] };
	}

	/** Facebook refused the call. The codes say why. */
	export class ApiError extends Error {
		constructor(
			message: string,
			readonly code: number,
			readonly subcode?: number,
		) {
			super(message);
		}
	}
}
