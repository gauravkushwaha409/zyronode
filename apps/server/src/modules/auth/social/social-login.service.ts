import { randomBytes } from "node:crypto";
import { Inject, Injectable, Logger, NotFoundException } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import { authConfig } from "@/config";
import type { User } from "@/generated/prisma/client";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { OtpService } from "@/shared/otp/otp.service";
import { UserCacheService } from "@/shared/user-cache/user-cache.service";
import {
	fetchJson,
	SOCIAL_PROVIDERS,
	type SocialProfile,
	type SocialProviderName,
} from "./social-providers";

/** A refusal that the login page explains to the user. */
export class SocialLoginError extends Error {
	constructor(
		readonly code: "email_missing" | "email_not_verified" | "email_in_use",
	) {
		super(code);
	}
}

@Injectable()
export class SocialLoginService {
	private readonly logger = new Logger(SocialLoginService.name);

	constructor(
		private readonly prisma: PrismaService,
		private readonly otpService: OtpService,
		private readonly userCache: UserCacheService,
		@Inject(authConfig.KEY)
		private readonly auth: ConfigType<typeof authConfig>,
	) {}

	/** The providers that have keys on this server. */
	enabledProviders(): SocialProviderName[] {
		return (Object.keys(SOCIAL_PROVIDERS) as SocialProviderName[]).filter(
			(name) =>
				this.auth.social[name].clientId && this.auth.social[name].clientSecret,
		);
	}

	/** Where to send the browser, and the state that must come back with it. */
	start(providerName: string): { url: string; state: string } {
		const { provider, app } = this.enabledProvider(providerName);
		const state = randomBytes(32).toString("hex");
		const query = new URLSearchParams({
			client_id: app.clientId,
			redirect_uri: app.callbackUrl,
			response_type: "code",
			scope: provider.scope,
			state,
		});
		return { url: `${provider.authorizeUrl}?${query}`, state };
	}

	/** Exchanges the code from the provider for the user it belongs to. */
	async finish(providerName: string, code: string): Promise<User> {
		const { name, provider, app } = this.enabledProvider(providerName);
		const { access_token: accessToken } = await fetchJson<{
			access_token?: string;
		}>(provider.tokenUrl, {
			method: "POST",
			headers: { Accept: "application/json" },
			body: new URLSearchParams({
				grant_type: "authorization_code",
				client_id: app.clientId,
				client_secret: app.clientSecret,
				redirect_uri: app.callbackUrl,
				code,
			}),
		});
		// GitHub answers 200 when it refuses the code.
		if (!accessToken) throw new Error(`${name} refused the login code`);

		const profile = await provider.getProfile(accessToken, app.clientSecret);
		const user = await this.findOrCreateUser(name, profile);
		await this.userCache.deleteProfile(user.id);
		return user;
	}

	private enabledProvider(providerName: string) {
		const name = this.enabledProviders().find((name) => name === providerName);
		if (!name) {
			throw new NotFoundException({
				message: "This login is not available",
				error_code: "SOCIAL_PROVIDER_NOT_FOUND",
			});
		}
		const {
			clientId = "",
			clientSecret = "",
			callbackUrl,
		} = this.auth.social[name];
		return {
			name,
			provider: SOCIAL_PROVIDERS[name],
			app: { clientId, clientSecret, callbackUrl },
		};
	}

	private async findOrCreateUser(
		provider: SocialProviderName,
		profile: SocialProfile,
	): Promise<User> {
		const identity = await this.prisma.userIdentity.findUnique({
			where: {
				provider_providerAccountId: {
					provider,
					providerAccountId: profile.accountId,
				},
			},
			include: { user: true },
		});
		if (identity) {
			const { user } = identity;
			// The first Google users were saved without isEmailVerified.
			const provesEmail =
				profile.emailVerified === true &&
				profile.email?.toLowerCase() === user.email.toLowerCase();
			return user.isEmailVerified || !provesEmail
				? user
				: this.linkToUser(user, provider, profile.accountId);
		}

		if (!profile.email) throw new SocialLoginError("email_missing");
		if (profile.emailVerified === false) {
			throw new SocialLoginError("email_not_verified");
		}

		const user = await this.findByEmail(profile.email);
		if (!user) return this.createUser(provider, profile, profile.email);
		// Without proof, anyone could enter someone's email there and get in here.
		if (!profile.emailVerified) throw new SocialLoginError("email_in_use");
		return this.linkToUser(user, provider, profile.accountId);
	}

	/** Sign-up keeps the letter case of the email, so ignore it here. */
	private async findByEmail(email: string): Promise<User | null> {
		return (
			(await this.prisma.user.findUnique({ where: { email } })) ??
			(await this.prisma.user.findFirst({
				where: { email: { equals: email, mode: "insensitive" } },
				orderBy: { createdAt: "asc" },
			}))
		);
	}

	private async createUser(
		provider: SocialProviderName,
		profile: SocialProfile,
		email: string,
	): Promise<User> {
		const user = await this.prisma.user.create({
			data: {
				email,
				firstName: profile.firstName,
				lastName: profile.lastName,
				profile: profile.picture,
				isEmailVerified: profile.emailVerified === true,
				identities: {
					create: { provider, providerAccountId: profile.accountId },
				},
			},
		});
		// The provider does not vouch for the email, so the user confirms it.
		if (!user.isEmailVerified) {
			try {
				await this.otpService.generateOtp(email);
			} catch (error) {
				// The user can ask for another code on the verify page.
				this.logger.error(`Failed to send verification email: ${error}`);
			}
		}
		return user;
	}

	/** Adds the login to an existing user. The provider has verified the email. */
	private async linkToUser(
		user: User,
		provider: SocialProviderName,
		providerAccountId: string,
	): Promise<User> {
		return this.prisma.$transaction(async (tx) => {
			let owner = user;
			if (!user.isEmailVerified) {
				// Whoever created this account never proved that the email is theirs.
				// It may be a trap, so remove every way in that they know.
				await tx.userIdentity.deleteMany({ where: { userId: user.id } });
				owner = await tx.user.update({
					where: { id: user.id },
					data: {
						password: null,
						tokenVersion: { increment: 1 },
						isEmailVerified: true,
					},
				});
			}
			await tx.userIdentity.upsert({
				where: { userId_provider: { userId: user.id, provider } },
				create: { userId: user.id, provider, providerAccountId },
				update: { providerAccountId },
			});
			return owner;
		});
	}
}
