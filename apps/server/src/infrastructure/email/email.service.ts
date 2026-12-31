import { SESv2Client, SendEmailCommand } from "@aws-sdk/client-sesv2";
import { Inject, Injectable, Logger } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import { awsConfig } from "@/config";
import {
	buildOtpEmail,
	buildPasswordResetEmail,
	buildTeamInvitationEmail,
	type EmailContent,
	type TeamInvitationEmail,
} from "./email.templates";

interface SendEmailInput extends EmailContent {
	to: string;
}

@Injectable()
export class EmailService {
	private readonly logger = new Logger(EmailService.name);
	private readonly client: SESv2Client;
	private readonly fromEmail: string | undefined;
	private readonly fromName: string | undefined;

	constructor(@Inject(awsConfig.KEY) aws: ConfigType<typeof awsConfig>) {
		this.client = new SESv2Client({ region: aws.region });
		this.fromEmail = aws.ses.fromEmail;
		this.fromName = aws.ses.fromName;

		if (!this.fromEmail) {
			this.logger.warn("SES_FROM_EMAIL is not set; email sending will fail");
		}
	}

	async sendOtp(to: string, code: string): Promise<void> {
		await this.send({ to, ...buildOtpEmail(code) });
	}

	async sendPasswordReset(to: string, resetUrl: string): Promise<void> {
		await this.send({ to, ...buildPasswordResetEmail(resetUrl) });
	}

	async sendTeamInvitation(
		to: string,
		invitation: TeamInvitationEmail,
	): Promise<void> {
		await this.send({ to, ...buildTeamInvitationEmail(invitation) });
	}

	private async send({
		to,
		subject,
		html,
		text,
	}: SendEmailInput): Promise<void> {
		if (!this.fromEmail) {
			throw new Error("SES_FROM_EMAIL is not set");
		}

		const from = this.fromName
			? `"${this.fromName}" <${this.fromEmail}>`
			: this.fromEmail;

		await this.client.send(
			new SendEmailCommand({
				FromEmailAddress: from,
				Destination: { ToAddresses: [to] },
				Content: {
					Simple: {
						Subject: { Data: subject, Charset: "UTF-8" },
						Body: {
							Html: { Data: html, Charset: "UTF-8" },
							Text: { Data: text, Charset: "UTF-8" },
						},
					},
				},
			}),
		);

		this.logger.log(`Email sent to ${to}`);
	}
}
