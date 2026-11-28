export const ENDPOINTS = {
	AUTH: {
		LOGIN: "/auth/login",
		SIGNUP: "/auth/sign-up",
		REGISTER: "/auth/register",
		ME: "/auth/me",
		LOGOUT: "/auth/logout",
		FORGOT_PASSWORD: "/auth/password/forgot",
		VERIFY_FORGOT_PASSWORD: "/auth/password/forgot/verify",
		VERIFY_EMAIL: "/auth/verify-email",
		RESEND_EMAIL: "/auth/resend-verification",
		USER_ONBOARDING: "/auth/user-onboarding",
	},
	ORGANIZATION: {
		CREATE: "/organization",
		GET_MY: "/organization/my-organization",
		SWITCH: "/organization/switch",
		MEMBERS: (organizationId: string) =>
			`/organization/${organizationId}/members`,
		PLANS: "/organization/plans",
		CURRENT_SUBSCRIPTION: (organizationId: string) =>
			`/organization/${organizationId}/current-subscription`,
	},
	BILLING: {
		// zyronode server endpoints (implemented)
		PORTAL: (organizationId: string) =>
			`/billing/organizations/${organizationId}/portal-session`,
		// chatboq-parity paths for the billing-subscription feature; the
		// services resolve against mock-billing-http until the server routes
		// land (swap the constructors back to apiClient then).
		PLANS: "/billing/plans",
		WORKSPACE_PLANS: "/billing/subscriptions/plans",
		WHITE_LABELING: {
			ROOT: "/billing/white-labeling",
			BRANDING: "/billing/white-labeling/branding",
			LOGO: "/billing/white-labeling/logo",
			SENDER: "/billing/white-labeling/sender",
			SENDER_CHECK: "/billing/white-labeling/sender/check",
			WEB_ADDRESS: "/billing/white-labeling/web-address",
			WEB_ADDRESS_CHECK: "/billing/white-labeling/web-address/check",
			REQUEST_KEEP: "/billing/white-labeling/request-keep",
		},
		ACCESS: {
			CONTACTS: "/billing/access/contacts",
			VIEWED: "/billing/access/viewed",
			REQUESTS: "/billing/access/requests",
		},
		SUBSCRIPTION: {
			CURRENT: "/billing/subscriptions/current",
			USAGE: "/billing/subscriptions/usage",
			UPCOMING_INVOICE: "/billing/subscriptions/upcoming-invoice",
			HISTORY: "/billing/subscriptions/history",
			CANCEL: "/billing/subscriptions/cancel",
			RESUME: "/billing/subscriptions/resume",
			START_TRIAL: "/billing/subscriptions/start-trial",
			UPGRADE_PREVIEW: "/billing/subscriptions/upgrade/preview",
			UPGRADE: "/billing/subscriptions/upgrade",
			CYCLE_SWITCH_TO_ANNUAL_PREVIEW:
				"/billing/subscriptions/cycle/switch-to-annual/preview",
			CYCLE_SCHEDULE_SWITCH_TO_MONTHLY_PREVIEW:
				"/billing/subscriptions/cycle/schedule-switch-to-monthly/preview",
			DOWNGRADE_PREVIEW: "/billing/subscriptions/downgrade/preview",
			DOWNGRADE: "/billing/subscriptions/downgrade",
			DOWNGRADE_CANCEL: "/billing/subscriptions/downgrade/cancel",
			CYCLE_SWITCH_TO_ANNUAL: "/billing/subscriptions/cycle/switch-to-annual",
			CYCLE_SCHEDULE_SWITCH_TO_MONTHLY:
				"/billing/subscriptions/cycle/schedule-switch-to-monthly",
			CYCLE_CANCEL_SCHEDULED_SWITCH:
				"/billing/subscriptions/cycle/cancel-scheduled-switch",
			PENDING_CHANGE_COMPLETE: "/billing/subscriptions/pending-change/complete",
		},
		STORAGE: {
			CHECK: "/billing/storage/check",
		},
		INVOICES: {
			LIST: "/invoices/",
			EXPORT: "/invoices/export",
			DETAIL: (invoiceUuid: string) => `/invoices/${invoiceUuid}`,
			PDF: (invoiceUuid: string) => `/invoices/${invoiceUuid}/pdf`,
			PAY: (invoiceUuid: string) => `/invoices/${invoiceUuid}/pay`,
		},
		PAYMENT_METHOD: {
			MAIN: "/billing/payment-methods/",
			LIST: "/billing/payment-methods/list",
			/** POST starts an in-app card setup (the form's client secret). */
			SETUP_INTENT: "/billing/payment-methods/setup-intent",
			/** POST saves the card of a finished in-app card setup. */
			ADD: "/billing/payment-methods/",
			SETUP: "/billing/payment-methods/setup",
			CONFIRM: "/billing/payment-methods/confirm",
			BACKUP_CONFIRM: "/billing/payment-methods/backup/confirm",
			BACKUP_REORDER: "/billing/payment-methods/backup/reorder",
			MAKE_MAIN: (paymentMethodUuid: string) =>
				`/billing/payment-methods/${paymentMethodUuid}/make-main`,
			REMOVE: (paymentMethodUuid: string) =>
				`/billing/payment-methods/${paymentMethodUuid}`,
		},
		COUPON: {
			CHECK: "/billing/subscription-coupon/check",
			/** GET active coupon, POST apply, DELETE remove. */
			ACTIVE: "/billing/subscription-coupon",
			PREVIEW: "/billing/subscription-coupon/preview",
		},
		CHECKOUT_SESSION: "/payment-integration/checkout-sessions",
		CHECKOUT: {
			PREVIEW: "/payment-integration/checkout/preview",
			CREATE: "/payment-integration/checkout/subscriptions",
			CURRENT_ATTEMPT: "/payment-integration/checkout/attempts/current",
			LATEST_RESULT: "/payment-integration/checkout/attempts/latest",
			RESUME_ATTEMPT: (attemptUuid: string) =>
				`/payment-integration/checkout/attempts/${attemptUuid}/resume`,
			CANCEL_ATTEMPT: (attemptUuid: string) =>
				`/payment-integration/checkout/attempts/${attemptUuid}/cancel`,
		},
		BILLING_DETAILS: "/payment-integration/billing-details",
		BILLING_PORTAL_SESSION: "/payment-integration/billing-portal-sessions",
	},
	AI_TOKENS: {
		BALANCE: "/ai-tokens/balance",
		USAGE_BY_FEATURE: "/ai-tokens/usage-by-feature",
		PACKS: "/billing/ai-tokens/packs",
		LOTS: "/billing/ai-tokens/lots",
		PACK_QUOTE: (packUuid: string) =>
			`/billing/ai-tokens/packs/${packUuid}/quote`,
		PURCHASES: "/billing/ai-tokens/purchases",
		CHECKOUT: (checkoutGroupId: string) =>
			`/billing/ai-tokens/checkouts/${checkoutGroupId}`,
		PURCHASE: (purchaseUuid: string) =>
			`/billing/ai-tokens/purchases/${purchaseUuid}`,
		PURCHASE_REFUND: (purchaseUuid: string) =>
			`/billing/ai-tokens/purchases/${purchaseUuid}/refund`,
		AUTO_RECHARGE: "/billing/ai-tokens/auto-recharge",
	},
	ROLE: {
		LIST: (organizationId: string) => `/organizations/${organizationId}/roles`,
		DETAIL: (organizationId: string, roleId: string) =>
			`/organizations/${organizationId}/roles/${roleId}`,
		PERMISSIONS: (organizationId: string) =>
			`/organizations/${organizationId}/permissions`,
	},
	TEAM: {
		LIST: (organizationId: string) => `/organizations/${organizationId}/teams`,
		DETAIL: (organizationId: string, teamId: string) =>
			`/organizations/${organizationId}/teams/${teamId}`,
		MEMBERS: (organizationId: string, teamId: string) =>
			`/organizations/${organizationId}/teams/${teamId}/members`,
		MEMBER: (organizationId: string, teamId: string, memberId: string) =>
			`/organizations/${organizationId}/teams/${teamId}/members/${memberId}`,
	},
	TEAM_INVITATION: {
		LIST: (organizationId: string) =>
			`/organizations/${organizationId}/team-invitations`,
		CREATE: (organizationId: string) =>
			`/organizations/${organizationId}/team-invitations`,
		REVOKE: (organizationId: string, invitationId: string) =>
			`/organizations/${organizationId}/team-invitations/${invitationId}/revoke`,
	},
	INBOX: {
		CONVERSATIONS: "/inbox/conversations",
		CONVERSATION: "/inbox/conversations",
		CREATE_CONVERSATION: "/conversations",
		SEND_MESSAGE: "/conversations",
		MARK_READ: "/conversations",
		UNREAD_STATS: "/inbox/conversations/unread-stats/analytics",
		MESSAGES: (conversationId: string) =>
			`/conversations/${conversationId}/messages`,
		MESSAGE: (conversationId: string, messageId: string) =>
			`/conversations/${conversationId}/messages/${messageId}`,
		UPLOAD: (conversationId: string) =>
			`/conversations/${conversationId}/uploads`,
		INTERNAL_NOTES: (conversationId: string) =>
			`/inbox/conversations/${conversationId}/internal-notes`,
	},
	VISITOR: {
		// every visitor route is tenant-scoped by path; the backend
		// re-checks membership so the id here is never trusted on its own
		LIST: (organizationId: string) => `/organizations/${organizationId}/visitors`,
		INFO: (organizationId: string, visitorId: string) =>
			`/organizations/${organizationId}/visitors/${visitorId}`,
		UPDATE_DETAILS: (organizationId: string, visitorId: string) =>
			`/organizations/${organizationId}/visitors/${visitorId}`,
		ASSIGNEE: (organizationId: string, visitorId: string) =>
			`/organizations/${organizationId}/visitors/${visitorId}/assignee`,
		NOTES: (organizationId: string, visitorId: string) =>
			`/organizations/${organizationId}/visitors/${visitorId}/notes`,
		STAT_CARDS: (organizationId: string) =>
			`/organizations/${organizationId}/visitors/analytics/stat-cards`,
		BY_COUNTRY: (organizationId: string) =>
			`/organizations/${organizationId}/visitors/analytics/by-country`,
		TOP_PAGES: (organizationId: string) =>
			`/organizations/${organizationId}/visitors/analytics/top-pages`,
		COUNTRY_OPTIONS: (organizationId: string) =>
			`/organizations/${organizationId}/visitors/filters/countries`,
	},
	CALLS: {
		ICE_SERVERS: "/calls/ice-servers",
		HISTORY: "/calls/history",
	},
	NOTIFICATIONS: {
		REGISTER_TOKEN: "/notifications/tokens",
		REMOVE_TOKEN: (token: string) => `/notifications/tokens/${token}`,
		PREFERENCES: "/notifications/preferences",
	},
	AI: {
		REWRITE: "/ai/rewrite",
		SUGGEST_REPLY: (conversationId: string) =>
			`/ai/conversations/${conversationId}/suggest-reply`,
	},
};
