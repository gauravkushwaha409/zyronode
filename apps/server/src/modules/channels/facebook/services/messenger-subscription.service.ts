import { Injectable, Logger } from "@nestjs/common";
import {
	type ChannelConnectionAccess,
	ChannelsService,
} from "@/modules/channels/channels.service";
import { MESSENGER_WEBHOOK_FIELDS } from "../types/messenger-webhook.types";
import { FacebookGraphClient } from "./facebook-graph.client";

/** Tells Facebook which Pages send their events to our webhook. */
@Injectable()
export class MessengerSubscriptionService {
	private readonly logger = new Logger(MessengerSubscriptionService.name);

	constructor(
		private readonly channels: ChannelsService,
		private readonly graph: FacebookGraphClient,
	) {}

	start({ externalId, accessToken }: ChannelConnectionAccess): Promise<void> {
		return this.graph.subscribe(
			externalId,
			accessToken,
			MESSENGER_WEBHOOK_FIELDS,
		);
	}

	/**
	 * Never throws. A Page must be removable when its token no longer works, and
	 * events of a Page that is not connected are ignored anyway.
	 */
	async stop(connectionId: string): Promise<void> {
		try {
			const connection = await this.channels.access(connectionId);
			if (!connection) return;
			await this.graph.unsubscribe(connection.externalId, connection.accessToken);
		} catch (error) {
			this.logger.warn(
				`Could not stop the events of ${connectionId}: ${(error as Error).message}`,
			);
		}
	}
}
