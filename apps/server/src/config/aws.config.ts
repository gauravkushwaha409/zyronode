import { registerAs } from "@nestjs/config";

export const awsConfig = registerAs("aws", () => ({
	region: process.env.AWS_REGION || "us-east-1",
	s3: {
		bucket: process.env.S3_BUCKET || "zyronode-uploads",
		/** Read-back base URL (bucket or CDN origin), without trailing slash. */
		publicUrl: process.env.S3_PUBLIC_URL?.replace(/\/$/, "") || undefined,
	},
	ses: {
		fromEmail: process.env.SES_FROM_EMAIL,
		fromName: process.env.SES_FROM_NAME,
	},
}));
