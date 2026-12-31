import { createHmac } from "node:crypto";

const TIMEOUT_MS = 10_000;
const FACEBOOK_GRAPH_VERSION = "v27.0";

export interface SocialProfile {
	/** The provider's permanent id of the account. */
	accountId: string;
	email?: string;
	/** What the provider says. Undefined if it does not say anything about it. */
	emailVerified?: boolean;
	firstName?: string;
	lastName?: string;
	/** Address of the profile picture. */
	picture?: string;
}

/** An OAuth 2.0 login service. Everything that differs between them is here. */
interface SocialProvider {
	authorizeUrl: string;
	tokenUrl: string;
	scope: string;
	getProfile(accessToken: string, clientSecret: string): Promise<SocialProfile>;
}

/** Errors never contain tokens or request URLs. */
export async function fetchJson<T>(
	url: string,
	init?: RequestInit,
): Promise<T> {
	const response = await fetch(url, {
		...init,
		signal: AbortSignal.timeout(TIMEOUT_MS),
	});
	if (!response.ok) {
		throw new Error(`${new URL(url).hostname} answered ${response.status}`);
	}
	return response.json() as Promise<T>;
}

const bearer = (accessToken: string) => ({
	headers: { Authorization: `Bearer ${accessToken}` },
});

const google: SocialProvider = {
	authorizeUrl: "https://accounts.google.com/o/oauth2/v2/auth",
	tokenUrl: "https://oauth2.googleapis.com/token",
	scope: "openid email profile",
	async getProfile(accessToken) {
		const user = await fetchJson<{
			sub: string;
			email?: string;
			email_verified?: boolean;
			given_name?: string;
			family_name?: string;
			picture?: string;
		}>("https://openidconnect.googleapis.com/v1/userinfo", bearer(accessToken));
		return {
			accountId: user.sub,
			email: user.email,
			emailVerified: user.email_verified === true,
			firstName: user.given_name,
			lastName: user.family_name,
			picture: user.picture,
		};
	},
};

const facebook: SocialProvider = {
	authorizeUrl: `https://www.facebook.com/${FACEBOOK_GRAPH_VERSION}/dialog/oauth`,
	tokenUrl: `https://graph.facebook.com/${FACEBOOK_GRAPH_VERSION}/oauth/access_token`,
	scope: "email,public_profile",
	async getProfile(accessToken, clientSecret) {
		const query = new URLSearchParams({
			fields: "id,email,first_name,last_name",
			access_token: accessToken,
			appsecret_proof: createHmac("sha256", clientSecret)
				.update(accessToken)
				.digest("hex"),
		});
		const user = await fetchJson<{
			id: string;
			email?: string;
			first_name?: string;
			last_name?: string;
		}>(`https://graph.facebook.com/${FACEBOOK_GRAPH_VERSION}/me?${query}`);
		return {
			accountId: user.id,
			email: user.email,
			// Facebook does not say whether the user confirmed the email.
			emailVerified: undefined,
			firstName: user.first_name,
			lastName: user.last_name,
		};
	},
};

const github: SocialProvider = {
	authorizeUrl: "https://github.com/login/oauth/authorize",
	tokenUrl: "https://github.com/login/oauth/access_token",
	scope: "read:user user:email",
	async getProfile(accessToken) {
		// The email in /user can be empty or unverified, so ask for the list.
		const [user, emails] = await Promise.all([
			fetchJson<{ id: number; name?: string | null; avatar_url?: string }>(
				"https://api.github.com/user",
				bearer(accessToken),
			),
			fetchJson<{ email: string; primary: boolean; verified: boolean }[]>(
				"https://api.github.com/user/emails",
				bearer(accessToken),
			),
		]);
		const primary = emails.find((email) => email.primary);
		const [firstName, ...otherNames] = user.name?.trim().split(/\s+/) ?? [];
		return {
			accountId: String(user.id),
			email: primary?.email,
			emailVerified: primary?.verified === true,
			firstName: firstName || undefined,
			lastName: otherNames.join(" ") || undefined,
			picture: user.avatar_url,
		};
	},
};

/**
 * To add a provider: describe it here, and add its keys to `authConfig.social`
 * and its button to the app. The database does not change.
 */
export const SOCIAL_PROVIDERS = { google, facebook, github };

export type SocialProviderName = keyof typeof SOCIAL_PROVIDERS;
