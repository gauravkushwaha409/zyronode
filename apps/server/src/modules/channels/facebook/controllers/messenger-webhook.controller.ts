import {
	Body,
	Controller,
	ForbiddenException,
	Get,
	HttpCode,
	Inject,
	Post,
	Query,
	Res,
	UseGuards,
} from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import { ApiExcludeController } from "@nestjs/swagger";
import type { Response } from "express";
import { channelsConfig } from "@/config";
import { FacebookSignatureGuard } from "../guards/facebook-signature.guard";
import { MessengerWebhookService } from "../services/messenger-webhook.service";
import type { MessengerWebhookBody } from "../types/messenger-webhook.types";

/** Called by Facebook, not by our apps. */
@ApiExcludeController()
@Controller("channels/facebook/webhook")
export class MessengerWebhookController {
	constructor(
		private readonly webhook: MessengerWebhookService,
		@Inject(channelsConfig.KEY)
		private readonly channels: ConfigType<typeof channelsConfig>,
	) {}

	/** Once, when someone saves the address in the Meta dashboard. */
	@Get()
	verify(
		@Query("hub.mode") mode: unknown,
		@Query("hub.verify_token") token: unknown,
		@Query("hub.challenge") challenge: unknown,
		@Res() response: Response,
	) {
		const { webhookVerifyToken } = this.channels.facebook;
		if (
			mode !== "subscribe" ||
			!webhookVerifyToken ||
			token !== webhookVerifyToken
		) {
			throw new ForbiddenException("Invalid verify token");
		}
		response.type("text/plain").send(String(challenge));
	}

	/**
	 * Facebook wants an answer within 5 seconds and stops sending events when
	 * too many fail. So this only puts the events in a queue.
	 */
	@Post()
	@HttpCode(200)
	@UseGuards(FacebookSignatureGuard)
	async receive(@Body() body: MessengerWebhookBody) {
		await this.webhook.enqueue(body);
		return { received: true };
	}
}
