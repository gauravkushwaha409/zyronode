export const QUERY_KEY = {
	AUTH: {
		ME: ["me"],
		LOGIN: ["auth-login"],
		SIGN_UP: ["auth-sign-up"],
		SOCIAL_PROVIDERS: ["auth-social-providers"],
	},
	ORGANIZATION: {
		MY: ["organization", "my"],
		MEMBERS: (organizationId: string) =>
			["organization", organizationId, "members"] as const,
		PLANS: ["organization", "plans"] as const,
		CURRENT_SUBSCRIPTION: (organizationId: string) =>
			["organization", organizationId, "subscription"] as const,
	},
	BILLING: {
		// Under PLANS, so every PLANS invalidation also refreshes it.
		WORKSPACE_PLANS: ["billing-plans", "workspace"],
		ACCESS_CONTACTS: ["billing-access-contacts"],
		CURRENT_SUBSCRIPTION: ["billing-current-subscription"],
		USAGE: ["billing-usage"],
		UPCOMING_INVOICE: ["billing-upcoming-invoice"],
		SUBSCRIPTION_HISTORY: ["billing-subscription-history"],
		CHECKOUT_PREVIEW: (planId: string, addressKey?: string) => [
			"billing-checkout-preview",
			planId,
			...(addressKey ? [{ address: addressKey }] : []),
		],
		CURRENT_CHECKOUT_ATTEMPT: ["billing-current-checkout-attempt"],
		LATEST_CHECKOUT_RESULT: ["billing-latest-checkout-result"] as const,
		UPGRADE_PREVIEW: (planId: string) => ["billing-upgrade-preview", planId],
		DOWNGRADE_PREVIEW: (planId: string) => ["billing-downgrade-preview", planId],
		SWITCH_TO_ANNUAL_PREVIEW: (planId: string) => [
			"billing-switch-to-annual-preview",
			planId,
		],
		SWITCH_TO_MONTHLY_PREVIEW: (planId: string) => [
			"billing-switch-to-monthly-preview",
			planId,
		],
		INVOICES: {
			LIST: (params: Record<string, unknown>) => ["billing-invoices", params],
			INVALIDATE: ["billing-invoices"],
		},
		PAYMENT_METHOD: {
			MAIN: ["billing-payment-method-main"],
			LIST: ["billing-payment-method-list"],
		},
	},
	NOTIFICATIONS: {
		PREFERENCES: ["notification-preferences"],
	},
	ROLE: {
		LIST: (organizationId: string) =>
			["organization", organizationId, "roles"] as const,
		PERMISSIONS: (organizationId: string) =>
			["organization", organizationId, "permissions"] as const,
	},
	TEAM: {
		LIST: (organizationId: string) =>
			["organization", organizationId, "teams"] as const,
	},
	TEAM_INVITATION: {
		PREVIEW: (token: string) => ["team-invitation-preview", token] as const,
		LIST: (organizationId: string) =>
			["organization", organizationId, "team-invitations"] as const,
	},
	INBOX: {
		/** Root key - invalidate this to refresh every inbox query at once. */
		ALL: ["inbox"] as const,
		CONVERSATIONS: (organizationId: string, filters?: Record<string, unknown>) =>
			filters
				? (["inbox", "conversations", organizationId, filters] as const)
				: (["inbox", "conversations", organizationId] as const),
		CONVERSATION_DETAIL: (
			conversationId: string | null,
			organizationId: string,
		) => ["inbox", "conversation", conversationId, organizationId] as const,
		UNREAD_STATS: ["inbox", "unread-stats"] as const,
		MESSAGES: (conversationId: string | null, limit?: number) =>
			["inbox", "messages", conversationId, limit] as const,
	},
	VISITOR: {
		/** Root key - invalidate this to refresh every visitor query at once. */
		ALL: (organizationId: string) => ["visitor", organizationId] as const,
		// `unknown` so feature-owned param types can be passed without
		// being forced to extend Record<string, unknown>
		LIST: (organizationId: string, filters?: unknown) =>
			["visitor", organizationId, "list", filters] as const,
		INFO: (organizationId: string, visitorId: string | null) =>
			["visitor", organizationId, "info", visitorId] as const,
		NOTES: (organizationId: string, visitorId: string | null) =>
			["visitor", organizationId, "notes", visitorId] as const,
		STAT_CARDS: (organizationId: string) =>
			["visitor", organizationId, "stat-cards"] as const,
		BY_COUNTRY: (organizationId: string) =>
			["visitor", organizationId, "by-country"] as const,
		TOP_PAGES: (organizationId: string) =>
			["visitor", organizationId, "top-pages"] as const,
		COUNTRY_OPTIONS: (organizationId: string) =>
			["visitor", organizationId, "country-options"] as const,
	},
	KNOWLEDGE: {
		/** Root key - invalidate this to refresh every knowledge query at once. */
		ALL: (organizationId: string) => ["knowledge", organizationId] as const,
		FILES: (organizationId: string, filters?: unknown) =>
			["knowledge", organizationId, "files", filters] as const,
		FILE_LIMITS: ["knowledge", "file-limits"] as const,
	},
	CHANNELS: {
		LIST: (organizationId: string) => ["channels", organizationId] as const,
	},
	AI_BEHAVIOR: {
		BEHAVIOR: (organizationId: string) =>
			["ai-behavior", organizationId] as const,
	},
};
