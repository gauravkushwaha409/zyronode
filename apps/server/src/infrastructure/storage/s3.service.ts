import {
	DeleteObjectCommand,
	GetObjectCommand,
	PutObjectCommand,
	S3Client,
} from "@aws-sdk/client-s3";
import { Inject, Injectable } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import { awsConfig } from "../../config";

@Injectable()
export class S3Service {
	private readonly client: S3Client;
	private readonly bucket: string;
	private readonly region: string;
	private readonly publicBaseUrl: string | undefined;

	constructor(@Inject(awsConfig.KEY) aws: ConfigType<typeof awsConfig>) {
		this.bucket = aws.s3.bucket;
		this.region = aws.region;
		this.publicBaseUrl = aws.s3.publicUrl;
		this.client = new S3Client({ region: this.region });
	}

	async putObject(params: {
		key: string;
		body: Buffer;
		contentType?: string;
	}): Promise<{ key: string; url: string }> {
		await this.client.send(
			new PutObjectCommand({
				Bucket: this.bucket,
				Key: params.key,
				Body: params.body,
				ContentType: params.contentType,
			}),
		);

		return { key: params.key, url: this.publicUrl(params.key) };
	}

	async getObject(key: string): Promise<Buffer> {
		const response = await this.client.send(
			new GetObjectCommand({
				Bucket: this.bucket,
				Key: key,
			}),
		);

		if (!response.Body) {
			throw new Error(`S3 object is empty: ${key}`);
		}

		const bytes = await response.Body.transformToByteArray();
		return Buffer.from(bytes);
	}

	/** Idempotent: succeeds even when the object does not exist. */
	async deleteObject(key: string): Promise<void> {
		await this.client.send(
			new DeleteObjectCommand({
				Bucket: this.bucket,
				Key: key,
			}),
		);
	}

	publicUrl(key: string): string {
		if (this.publicBaseUrl) {
			return `${this.publicBaseUrl}/${key}`;
		}
		return `https://${this.bucket}.s3.${this.region}.amazonaws.com/${key}`;
	}
}
