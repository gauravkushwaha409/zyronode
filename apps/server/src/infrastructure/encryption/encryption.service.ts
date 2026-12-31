import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import { channelsConfig } from "../../config";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const TAG_LENGTH = 16;

/** Encrypts secrets that must be stored and read back, such as access tokens. */
@Injectable()
export class EncryptionService {
	constructor(
		@Inject(channelsConfig.KEY)
		private readonly channels: ConfigType<typeof channelsConfig>,
	) {}

	get isConfigured(): boolean {
		return !!this.channels.encryptionKey;
	}

	encrypt(text: string): string {
		const iv = randomBytes(IV_LENGTH);
		const cipher = createCipheriv(ALGORITHM, this.key(), iv, {
			authTagLength: TAG_LENGTH,
		});
		const encrypted = Buffer.concat([
			cipher.update(text, "utf8"),
			cipher.final(),
		]);
		return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString("base64");
	}

	/** Throws if the value was changed or encrypted with another key. */
	decrypt(value: string): string {
		const data = Buffer.from(value, "base64");
		const decipher = createDecipheriv(
			ALGORITHM,
			this.key(),
			data.subarray(0, IV_LENGTH),
			{ authTagLength: TAG_LENGTH },
		);
		decipher.setAuthTag(data.subarray(IV_LENGTH, IV_LENGTH + TAG_LENGTH));
		return Buffer.concat([
			decipher.update(data.subarray(IV_LENGTH + TAG_LENGTH)),
			decipher.final(),
		]).toString("utf8");
	}

	private key(): Buffer {
		if (!this.channels.encryptionKey) {
			throw new Error("CHANNEL_ENCRYPTION_KEY is not set");
		}
		return Buffer.from(this.channels.encryptionKey, "hex");
	}
}
