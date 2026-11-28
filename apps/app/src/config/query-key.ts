export const QUERY_KEY = {
	AUTH: {
		ME: ["me"],
		LOGIN: ["auth-login"],
		SIGN_UP: ["auth-sign-up"],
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
		PLANS: ["billing-plans"],
		// Under PLANS, so every PLANS invalidation also refreshes it.
		WORKSPACE_PLANS: ["billing-plans", "workspace"],
		WHITE_LABELING: ["billing-white-labeling"],
		ACCESS_CONTACTS: ["billing-access-contacts"],
		CURRENT_SUBSCRIPTION: ["billing-current-subscription"],
		USAGE: ["billing-usage"],
		AI_TOKEN_BALANCE: ["billing-ai-token-balance"],
		AI_TOKEN_USAGE_BY_FEATURE: ["billing-ai-token-usage-by-feature"],
		AI_TOKEN_PACKS: ["billing-ai-token-packs"],
		AI_TOKEN_PACK_QUOTE: (packUuid: string, quantity: number) => [
			"billing-ai-token-pack-quote",
			packUuid,
			quantity,
		],
		AI_TOKEN_LOTS: ["billing-ai-token-lots"],
		AI_TOKEN_LOTS_LIST: (params: Record<string, unknown>) => [
			"billing-ai-token-lots",
			params,
		],
		// Own prefix: invalidating the list never refetches a polled checkout.
		AI_TOKEN_CHECKOUT: (checkoutGroupId: string) => [
			"billing-ai-token-checkout",
			checkoutGroupId,
		],
		AI_TOKEN_PURCHASES: {
			LIST: (params: Record<string, unknown>) => [
				"billing-ai-token-purchases",
				params,
			],
			// Own prefix: invalidating the list never refetches a polled purchase.
			DETAIL: (purchaseUuid: string) => [
				"billing-ai-token-purchase",
				purchaseUuid,
			],
			INVALIDATE: ["billing-ai-token-purchases"],
		},
		AI_TOKEN_AUTO_RECHARGE: ["billing-ai-token-auto-recharge"],
		UPCOMING_INVOICE: ["billing-upcoming-invoice"],
		SUBSCRIPTION_HISTORY: ["billing-subscription-history"],
		CHECKOUT_PREVIEW: (
			planId: number,
			couponCode?: string,
			addressKey?: string,
		) => [
			"billing-checkout-preview",
			planId,
			...(couponCode ? [couponCode] : []),
			...(addressKey ? [{ address: addressKey }] : []),
		],
		BILLING_DETAILS: ["billing-details"],
		CURRENT_CHECKOUT_ATTEMPT: ["billing-current-checkout-attempt"],
		LATEST_CHECKOUT_RESULT: ["billing-latest-checkout-result"] as const,
		UPGRADE_PREVIEW: (planId: number) => ["billing-upgrade-preview", planId],
		DOWNGRADE_PREVIEW: (planId: number) => ["billing-downgrade-preview", planId],
		SWITCH_TO_ANNUAL_PREVIEW: (planId: number) => [
			"billing-switch-to-annual-preview",
			planId,
		],
		SWITCH_TO_MONTHLY_PREVIEW: (planId: number) => [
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
		COUPON: {
			ACTIVE: ["billing-active-coupon"],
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
		LIST: (organizationId: string) =>
			["organization", organizationId, "team-invitations"] as const,
	},
	INBOX: {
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
};
