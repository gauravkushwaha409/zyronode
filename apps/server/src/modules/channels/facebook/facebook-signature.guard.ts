import { createHmac, timingSafeEqual } from "node:crypto";
import {
	type CanActivate,
	type ExecutionContext,
	Inject,
	Injectable,
	type RawBodyRequest,
} from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import type { Request } from "express";
import { channelsConfig } from "../../../config";

/** Allows only requests that Facebook signed with our app secret. */
@Injectable()
export class FacebookSignatureGuard implements CanActivate {
	constructor(
		@Inject(channelsConfig.KEY)
		private readonly channels: ConfigType<typeof channelsConfig>,
	) {}

	canActivate(context: ExecutionContext): boolean {
		const { rawBody, headers } = context
			.switchToHttp()
			.getRequest<RawBodyRequest<Request>>();
		const { appSecret } = this.channels.facebook;
		const signature = headers["x-hub-signature-256"];
		if (!rawBody || !appSecret || typeof signature !== "string") return false;

		const expected = Buffer.from(
			`sha256=${createHmac("sha256", appSecret).update(rawBody).digest("hex")}`,
		);
		const received = Buffer.from(signature);
		return (
			received.length === expected.length && timingSafeEqual(received, expected)
		);
	}
}
