/**
 * Single source of truth for every Redis key and pub/sub channel.
 * Changing a string here orphans existing data stored under the old key.
 */
export const RedisKey = {
	/** ZSET per org: member = visitorId, score = last heartbeat epoch ms. */
	visitorPresence: (organizationId: string) =>
		`visitor-presence:${organizationId}` as const,
	/** STRING: cached visitor stat card numbers JSON, expires after stats TTL. */
	visitorStats: (organizationId: string) =>
		`visitor-stats:${organizationId}` as const,
	/** STRING: OTP code for an email + purpose, expires after OTP TTL. */
	otp: (purpose: string, email: string) => `otp:${purpose}:${email}` as const,
	/** STRING: who started a Facebook login and for which organization, keyed by the OAuth state. */
	facebookLogin: (state: string) => `facebook-login:${state}` as const,
	/** STRING: userId for a password-reset token, expires after reset TTL. */
	passwordReset: (token: string) => `password-reset:${token}` as const,
	/** STRING: cached user profile JSON for GET /me, expires after profile TTL. */
	userProfile: (userId: string) => `user:profile:${userId}` as const,
	/** STRING: cached org list JSON for GET /organization/my-organization, expires after orgs TTL. */
	userOrganizations: (userId: string) => `user:organizations:${userId}` as const,
	/** STRING: cached conversation detail JSON, tenant-scoped. */
	conversationDetail: (organizationId: string, conversationId: string) =>
		`conversation:detail:${organizationId}:${conversationId}` as const,
} as const;
