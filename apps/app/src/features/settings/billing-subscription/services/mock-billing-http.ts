import type {
	AxiosInstance,
	AxiosRequestConfig,
	AxiosResponse,
} from "@package/api-client";
import { apiClient } from "@/lib";

/**
 * Transport for the Billing & Subscription feature. Routes listed in
 * `REAL_ROUTES` are implemented on the server and forwarded to `apiClient`;
 * every other call resolves against sample payloads shaped like the chatboq
 * API. Remove a route from the mock (and add it to `REAL_ROUTES`) as the
 * server implements it.
 */

export const REAL_ROUTES: ReadonlyArray<{
	method: "GET" | "POST";
	path: string;
}> = [
	{ method: "GET", path: "/billing/plans" },
	{ method: "GET", path: "/billing/subscriptions/plans" },
	{ method: "GET", path: "/billing/subscriptions/current-subscription" },
	{ method: "GET", path: "/billing/subscriptions/history" },
	{ method: "GET", path: "/billing/subscriptions/upcoming-invoice" },
	{ method: "POST", path: "/billing/subscriptions/upgrade/preview" },
	{ method: "POST", path: "/billing/subscriptions/upgrade" },
	{ method: "POST", path: "/billing/subscriptions/pending-change/complete" },
	{ method: "POST", path: "/billing/subscriptions/cancel" },
	{ method: "POST", path: "/billing/subscriptions/resume" },
	{ method: "POST", path: "/billing/subscriptions/downgrade/preview" },
	{ method: "POST", path: "/billing/subscriptions/downgrade" },
	{ method: "POST", path: "/billing/subscriptions/downgrade/cancel" },
	{
		method: "POST",
		path: "/billing/subscriptions/cycle/switch-to-annual/preview",
	},
	{ method: "POST", path: "/billing/subscriptions/cycle/switch-to-annual" },
	{
		method: "POST",
		path: "/billing/subscriptions/cycle/schedule-switch-to-monthly/preview",
	},
	{
		method: "POST",
		path: "/billing/subscriptions/cycle/schedule-switch-to-monthly",
	},
	{
		method: "POST",
		path: "/billing/subscriptions/cycle/cancel-scheduled-switch",
	},
	{
		method: "POST",
		path: "/payment-integration/checkout-sessions",
	},
	{
		method: "POST",
		path: "/payment-integration/checkout/preview",
	},
];

type MockHandler = (
	url: string,
	body: unknown,
	config?: AxiosRequestConfig,
) => { data: unknown; status?: number; blob?: boolean };

const NOW = Date.now();
const iso = (offsetMs: number) => new Date(NOW + offsetMs).toISOString();
const DAY = 24 * 60 * 60 * 1000;

const SUB_UUID = "sub_mock_0001";

function envelope<T>(data: T, status = 200): AxiosResponse {
	return {
		data: {
			success: status < 400,
			message: "",
			status_code: status,
			data,
		},
		status,
		statusText: status === 200 ? "OK" : "Error",
		headers: {},
		config: {} as AxiosResponse["config"],
	};
}

function blobResponse(text: string, type: string): AxiosResponse {
	return {
		data: new Blob([text], { type }),
		status: 200,
		statusText: "OK",
		headers: {},
		config: {} as AxiosResponse["config"],
	};
}

// ---------------------------------------------------------------------------
// Sample entities
// ---------------------------------------------------------------------------

const planLimits = (agents: number, storageMb: number) => [
	{ feature_key: "agents", limit_value: agents, is_unlimited: agents === 0 },
	{
		feature_key: "storage_mb",
		limit_value: storageMb * 1024 * 1024,
		is_unlimited: storageMb === 0,
	},
	{ feature_key: "websites", limit_value: 5, is_unlimited: false },
	{
		feature_key: "conversations_monthly",
		limit_value: 1000,
		is_unlimited: false,
	},
	{
		feature_key: "knowledge_articles_limit",
		limit_value: 100,
		is_unlimited: false,
	},
	{ feature_key: "custom_inboxes", limit_value: 3, is_unlimited: false },
	{
		feature_key: "visitors",
		limit_value: 50000,
		is_unlimited: false,
	},
	{ feature_key: "tickets", limit_value: 100, is_unlimited: false },
	{ feature_key: "file_shares", limit_value: 5, is_unlimited: false },
	{ feature_key: "log_retention_days", limit_value: 30, is_unlimited: false },
	{
		feature_key: "campaign_emails_daily",
		limit_value: 100,
		is_unlimited: false,
	},
];

const PLANS = [
	{
		id: "plan_free",
		uuid: "plan_free",
		name: "Free",
		slug: "free",
		price: 0,
		currency: "usd",
		interval: "monthly",
		is_active: true,
		features: ["Live chat widget", "Knowledge base (100 articles)"],
		is_contact_sales: false,
		has_active_stripe_price: true,
		limits: planLimits(5, 1024),
		ai_token_allowance: 100,
		trial_enabled: false,
	},
	{
		id: "plan_starter_monthly",
		uuid: "plan_starter_monthly",
		name: "Starter",
		slug: "starter-monthly",
		price: 3500,
		currency: "usd",
		interval: "monthly",
		is_active: true,
		features: ["20 agent seats", "AI replies & summaries"],
		is_contact_sales: false,
		has_active_stripe_price: true,
		limits: planLimits(20, 10240),
		ai_token_allowance: 100000,
		trial_enabled: true,
	},
	{
		id: "plan_starter_annually",
		uuid: "plan_starter_annually",
		name: "Starter",
		slug: "starter-annually",
		price: 35000,
		currency: "usd",
		interval: "annually",
		is_active: true,
		features: ["20 agent seats", "AI replies & summaries"],
		is_contact_sales: false,
		has_active_stripe_price: true,
		limits: planLimits(20, 10240),
		ai_token_allowance: 100000,
		trial_enabled: true,
	},
	{
		id: "plan_business_monthly",
		uuid: "plan_business_monthly",
		name: "Business",
		slug: "business-monthly",
		price: 14900,
		currency: "usd",
		interval: "monthly",
		is_active: true,
		features: ["Unlimited agent seats", "SSO & audit export"],
		is_contact_sales: false,
		has_active_stripe_price: true,
		limits: planLimits(0, 51200),
		ai_token_allowance: 500000,
		trial_enabled: true,
	},
	{
		id: "plan_business_annually",
		uuid: "plan_business_annually",
		name: "Business",
		slug: "business-annually",
		price: 149000,
		currency: "usd",
		interval: "annually",
		is_active: true,
		features: ["Unlimited agent seats", "SSO & audit export"],
		is_contact_sales: false,
		has_active_stripe_price: true,
		limits: planLimits(0, 51200),
		ai_token_allowance: 500000,
		trial_enabled: true,
	},
	{
		id: "plan_enterprise",
		uuid: "plan_enterprise",
		name: "Enterprise",
		slug: "enterprise",
		price: 0,
		currency: "usd",
		interval: "monthly",
		is_active: true,
		features: ["Custom limits", "Dedicated support"],
		is_contact_sales: true,
		has_active_stripe_price: false,
		limits: planLimits(0, 0),
		ai_token_allowance: null,
		trial_enabled: false,
	},
];

const WORKSPACE_PLANS = PLANS.map((plan) => ({
	...plan,
	can_purchase: !plan.is_contact_sales && plan.id !== "plan_free",
	trial_days: 14,
}));

const CURRENT_SUBSCRIPTION = {
	subscription_uuid: SUB_UUID,
	plan_id: 2,
	status: "active",
	auto_renew: true,
	cancel_at_period_end: false,
	current_period_start: iso(-12 * DAY),
	current_period_end: iso(18 * DAY),
	billing_cycle: "monthly",
	trial_ends_at: null,
	trial_used_at: iso(-30 * DAY),
	can_start_trial: false,
	trial_state: null,
	trialed_plan_id: null,
	trial_days_left: null,
	past_due_at: null,
	grace_period_ends_at: null,
	scheduled_downgrade_plan_id: null,
	data_deletion_acknowledged: false,
	data_deletion_acknowledged_at: null,
	created_at: iso(-42 * DAY),
	billing_details_missing: false,
	price_paid: 3500,
};

const USAGE = {
	rows: [
		{
			key: "agents",
			kind: "counted",
			used: 4,
			limit: 20,
			unlimited: false,
			over_limit: false,
		},
		{
			key: "websites",
			kind: "counted",
			used: 1,
			limit: 5,
			unlimited: false,
			over_limit: false,
		},
		{
			key: "tickets",
			kind: "monthly",
			used: 12,
			limit: 100,
			unlimited: false,
			over_limit: false,
		},
		{
			key: "storage_mb",
			kind: "monthly",
			used: 3 * 1024 * 1024 * 1024,
			limit: 10 * 1024 * 1024 * 1024,
			unlimited: false,
			over_limit: false,
			breakdown: {
				attachments: 1.5 * 1024 * 1024 * 1024,
				knowledge: 800 * 1024 * 1024,
				recordings: 500 * 1024 * 1024,
				sounds: 224 * 1024 * 1024,
			},
		},
		{
			key: "knowledge_articles_limit",
			kind: "counted",
			used: 42,
			limit: 100,
			unlimited: false,
			over_limit: false,
		},
		{
			key: "custom_inboxes",
			kind: "counted",
			used: 1,
			limit: 3,
			unlimited: false,
			over_limit: false,
		},
		{
			key: "visitors",
			kind: "monthly",
			used: 1280,
			limit: 50000,
			unlimited: false,
			over_limit: false,
		},
		{
			key: "conversations",
			kind: "monthly",
			used: 326,
			limit: 1000,
			unlimited: false,
			over_limit: false,
		},
		{
			key: "campaign_emails_daily",
			kind: "daily",
			used: 0,
			limit: 100,
			unlimited: false,
			over_limit: false,
		},
		{
			key: "file_shares",
			kind: "per_conversation",
			used: null,
			limit: 5,
			unlimited: false,
			over_limit: false,
		},
		{
			key: "log_retention_days",
			kind: "retention",
			used: null,
			limit: 30,
			unlimited: false,
			over_limit: false,
		},
	],
	storage_alert_level: 0,
};

const UPCOMING_INVOICE = {
	scheduled: true,
	currency: "usd",
	due_date: iso(18 * DAY),
	period_start: iso(-12 * DAY),
	period_end: iso(18 * DAY),
	billing_cycle: "monthly",
	lines: [
		{
			description: "Starter plan (monthly)",
			amount: 3500,
			period_start: iso(-12 * DAY),
			period_end: iso(18 * DAY),
		},
	],
	discounts: [],
	taxes: [],
	tax_calculated: false,
	subtotal: 3500,
	total_excluding_tax: 3500,
	tax_total: 0,
	total: 3500,
	credit_applied: 0,
	amount_due: 3500,
	scheduled_change: null,
};

const INVOICES = [
	{
		uuid: "inv_mock_0003",
		invoice_number: "INV-1003",
		status: "open",
		display_status: "upcoming",
		due_at: iso(18 * DAY),
		amount_due: 3500,
		amount_paid: 0,
		currency: "usd",
		period_start: iso(-12 * DAY),
		period_end: iso(18 * DAY),
		hosted_invoice_url: null,
		invoice_pdf_url: null,
		issued_at: iso(-12 * DAY),
		discount_code: null,
		discount_amount: 0,
		tax_amount: 0,
		invoice_type: "subscription",
		line_label: null,
	},
	{
		uuid: "inv_mock_0002",
		invoice_number: "INV-1002",
		status: "paid",
		display_status: "paid",
		due_at: iso(-12 * DAY),
		amount_due: 3500,
		amount_paid: 3500,
		currency: "usd",
		period_start: iso(-42 * DAY),
		period_end: iso(-12 * DAY),
		hosted_invoice_url: "https://pay.stripe.com/invoice/mock_0002",
		invoice_pdf_url: "https://pay.stripe.com/invoice/mock_0002/pdf",
		issued_at: iso(-42 * DAY),
		discount_code: null,
		discount_amount: 0,
		tax_amount: 0,
		invoice_type: "subscription",
		line_label: null,
	},
	{
		uuid: "inv_mock_0001",
		invoice_number: "INV-1001",
		status: "paid",
		display_status: "paid",
		due_at: iso(-42 * DAY),
		amount_due: 3500,
		amount_paid: 3500,
		currency: "usd",
		period_start: iso(-72 * DAY),
		period_end: iso(-42 * DAY),
		hosted_invoice_url: "https://pay.stripe.com/invoice/mock_0001",
		invoice_pdf_url: "https://pay.stripe.com/invoice/mock_0001/pdf",
		issued_at: iso(-72 * DAY),
		discount_code: null,
		discount_amount: 0,
		tax_amount: 0,
		invoice_type: "subscription",
		line_label: null,
	},
];

const HISTORY = {
	items: [
		{
			uuid: "hist_0004",
			transition_type: "upgraded",
			from_plan_id: 1,
			to_plan_id: 2,
			actor_id: null,
			created_at: iso(-42 * DAY),
		},
		{
			uuid: "hist_0003",
			transition_type: "trial_converted",
			from_plan_id: 2,
			to_plan_id: 2,
			actor_id: null,
			created_at: iso(-42 * DAY),
		},
		{
			uuid: "hist_0002",
			transition_type: "trial_started",
			from_plan_id: 1,
			to_plan_id: 2,
			actor_id: null,
			created_at: iso(-56 * DAY),
		},
		{
			uuid: "hist_0001",
			transition_type: "created",
			from_plan_id: null,
			to_plan_id: 1,
			actor_id: null,
			created_at: iso(-70 * DAY),
		},
	],
	total: 4,
	limit: 20,
	offset: 0,
};

const PAYMENT_METHOD_MAIN = {
	payment_method_uuid: "pm_mock_0001",
	card_brand: "visa",
	card_last4: "4242",
	card_exp_month: 12,
	card_exp_year: 2030,
};

const PAYMENT_METHOD_BACKUP = {
	payment_method_uuid: "pm_mock_0002",
	card_brand: "mastercard",
	card_last4: "5555",
	card_exp_month: 4,
	card_exp_year: 2029,
	priority: 2,
	is_main: false,
};

interface MockNotificationPreference {
	notification_type: string;
	in_app_enabled: boolean;
	push_enabled: boolean;
	sound: string | null;
}

const NOTIFICATION_SETTINGS: {
	preferences: MockNotificationPreference[];
	desktop_notifications_enabled: boolean;
	dnd: {
		enabled: boolean;
		until: string | null;
		duration_minutes: number | null;
	};
	sound_volume: number;
	email: { assigned_unread: boolean; daily_summary: boolean };
} = {
	preferences: [],
	desktop_notifications_enabled: true,
	dnd: { enabled: false, until: null, duration_minutes: null },
	sound_volume: 80,
	email: { assigned_unread: true, daily_summary: true },
};

// ---------------------------------------------------------------------------
// Handlers
// ---------------------------------------------------------------------------

function invoiceFromUrl(url: string) {
	const uuid = url.split("/").filter(Boolean).at(-2) ?? "inv_mock_0003";
	const base = INVOICES.find((invoice) => invoice.uuid === uuid) ?? INVOICES[0];
	return { ...base, uuid };
}

function planChangeResult(planId: unknown) {
	return {
		status: "applied",
		client_secret: null,
		subscription_uuid: SUB_UUID,
		plan_id: typeof planId === "string" ? planId : "plan_starter_monthly",
		subscription_status: "active",
	};
}

function upgradePreview() {
	return {
		amount_due: 3500,
		currency: "usd",
		tax_amount: null,
		total: 3500,
	};
}

function checkoutPreview(body: Record<string, unknown>) {
	const planId =
		typeof body.plan_id === "string" ? body.plan_id : "plan_starter_monthly";
	const plan = PLANS.find((item) => item.id === planId) ?? PLANS[1];
	return {
		plan_id: plan.id,
		plan_name: plan.name,
		interval: plan.interval,
		currency: "usd",
		subtotal: plan.price,
		tax_amount: null,
		total_due_today: plan.price,
		renewal_amount: plan.price,
		renewal_interval: plan.interval,
		tax_status: "not_collected",
		discount_amount: 0,
	};
}

function checkoutAttemptSession(body: Record<string, unknown>) {
	const planId =
		typeof body.plan_id === "string" ? body.plan_id : "plan_starter_monthly";
	const plan = PLANS.find((item) => item.id === planId) ?? PLANS[1];
	return {
		attempt_uuid: "att_mock_0001",
		next_action: "none",
		client_secret: null,
		amount_due: plan.price,
		currency: "usd",
		expires_at: iso(60 * 60 * 1000),
	};
}

function bodyObject(body: unknown): Record<string, unknown> {
	return body && typeof body === "object"
		? (body as Record<string, unknown>)
		: {};
}

type Route = { method: string; match: string | RegExp; handler: MockHandler };

const ROUTES: Route[] = [
	// Billing access (lock page)
	{
		method: "GET",
		match: "/billing/access/contacts",
		handler: () => ({
			data: {
				contacts: [
					{
						name: "Ada Owner",
						role: { key: "owner", name: "Owner" },
					},
					{
						name: "Sam Billing",
						role: { key: "billing", name: "Billing" },
					},
				],
				last_requested_at: null,
				next_request_at: null,
			},
		}),
	},
	{
		method: "POST",
		match: "/billing/access/viewed",
		handler: () => ({ data: { recorded: true } }),
	},
	{
		method: "POST",
		match: "/billing/access/requests",
		handler: () => ({
			data: {
				status: "sent",
				requested_at: iso(0),
				next_request_at: iso(DAY),
			},
		}),
	},

	// Plans
	{ method: "GET", match: "/billing/plans", handler: () => ({ data: PLANS }) },
	{
		method: "GET",
		match: "/billing/subscriptions/plans",
		handler: () => ({ data: WORKSPACE_PLANS }),
	},

	// Subscription
	{
		method: "GET",
		match: "/billing/subscriptions/current-subscription",
		handler: () => ({ data: CURRENT_SUBSCRIPTION }),
	},
	{
		method: "GET",
		match: "/billing/subscriptions/usage",
		handler: () => ({ data: USAGE }),
	},
	{
		method: "GET",
		match: "/billing/storage/check",
		handler: () => ({ data: { can_store: true } }),
	},
	{
		method: "GET",
		match: "/billing/subscriptions/upcoming-invoice",
		handler: () => ({ data: UPCOMING_INVOICE }),
	},
	{
		method: "GET",
		match: "/billing/subscriptions/history",
		handler: () => ({ data: HISTORY }),
	},
	{
		method: "POST",
		match: "/billing/subscriptions/upgrade/preview",
		handler: () => ({ data: upgradePreview() }),
	},
	{
		method: "POST",
		match: "/billing/subscriptions/upgrade",
		handler: (_url, body) => ({
			data: planChangeResult(bodyObject(body).plan_id),
		}),
	},
	{
		method: "POST",
		match: "/billing/subscriptions/downgrade/preview",
		handler: () => ({
			data: {
				effective_at: iso(30 * DAY),
				over_limit_features: [],
				deletion_impact: null,
			},
		}),
	},
	{
		method: "POST",
		match: "/billing/subscriptions/downgrade",
		handler: (_url, body) => ({
			data: {
				subscription_uuid: SUB_UUID,
				scheduled_downgrade_plan_id:
					typeof bodyObject(body).plan_id === "number"
						? bodyObject(body).plan_id
						: 1,
				effective_at: iso(30 * DAY),
				over_limit_features: [],
			},
		}),
	},
	{
		method: "POST",
		match: "/billing/subscriptions/downgrade/cancel",
		handler: () => ({
			data: {
				subscription_uuid: SUB_UUID,
				scheduled_downgrade_plan_id: null,
			},
		}),
	},
	{
		method: "POST",
		match: "/billing/subscriptions/cycle/switch-to-annual/preview",
		handler: () => ({ data: upgradePreview() }),
	},
	{
		method: "POST",
		match: "/billing/subscriptions/cycle/switch-to-annual",
		handler: (_url, body) => ({
			data: planChangeResult(bodyObject(body).plan_id),
		}),
	},
	{
		method: "POST",
		match: "/billing/subscriptions/cycle/schedule-switch-to-monthly/preview",
		handler: () => ({
			data: { effective_at: iso(30 * DAY) },
		}),
	},
	{
		method: "POST",
		match: "/billing/subscriptions/cycle/schedule-switch-to-monthly",
		handler: () => ({
			data: {
				subscription_uuid: SUB_UUID,
				scheduled_downgrade_plan_id: null,
				effective_at: iso(30 * DAY),
			},
		}),
	},
	{
		method: "POST",
		match: "/billing/subscriptions/cycle/cancel-scheduled-switch",
		handler: () => ({
			data: {
				subscription_uuid: SUB_UUID,
				scheduled_downgrade_plan_id: null,
			},
		}),
	},
	{
		method: "POST",
		match: "/billing/subscriptions/pending-change/complete",
		handler: (_url, _body) => ({ data: planChangeResult(undefined) }),
	},
	{
		method: "POST",
		match: "/billing/subscriptions/start-trial",
		handler: (_url, body) => ({
			data: {
				subscription_uuid: SUB_UUID,
				plan_id:
					typeof bodyObject(body).plan_id === "number"
						? bodyObject(body).plan_id
						: 2,
				status: "trialing",
				trial_ends_at: iso(14 * DAY),
			},
		}),
	},
	{
		method: "POST",
		match: "/billing/subscriptions/cancel",
		handler: () => ({
			data: {
				subscription_uuid: SUB_UUID,
				cancel_at_period_end: true,
				current_period_end: iso(18 * DAY),
			},
		}),
	},
	{
		method: "POST",
		match: "/billing/subscriptions/resume",
		handler: () => ({
			data: {
				subscription_uuid: SUB_UUID,
				cancel_at_period_end: false,
				auto_renew: true,
			},
		}),
	},

	// Checkout (in-app attempts)
	{
		method: "POST",
		match: "/payment-integration/checkout/preview",
		handler: (_url, body) => ({ data: checkoutPreview(bodyObject(body)) }),
	},
	{
		method: "POST",
		match: "/payment-integration/checkout/subscriptions",
		handler: (_url, body) => ({ data: checkoutAttemptSession(bodyObject(body)) }),
	},
	{
		method: "GET",
		match: "/payment-integration/checkout/attempts/current",
		handler: () => ({ data: null }),
	},
	{
		method: "GET",
		match: "/payment-integration/checkout/attempts/latest",
		handler: () => ({ data: null }),
	},
	{
		method: "POST",
		match: /^\/payment-integration\/checkout\/attempts\/[^/]+\/resume$/,
		handler: (url, _body) => ({
			data: {
				attempt_uuid: url.split("/").at(-2) ?? "att_mock_0001",
				next_action: "none",
				client_secret: null,
				amount_due: 3500,
				currency: "usd",
				expires_at: iso(60 * 60 * 1000),
			},
		}),
	},
	{
		method: "POST",
		match: /^\/payment-integration\/checkout\/attempts\/[^/]+\/cancel$/,
		handler: (url) => ({
			data: {
				attempt_uuid: url.split("/").at(-2) ?? "att_mock_0001",
				plan_id: 2,
				status: "cancelled",
				closed_at: iso(0),
			},
		}),
	},

	// Hosted checkout session (Stripe redirect flows)
	{
		method: "POST",
		match: "/payment-integration/checkout-sessions",
		handler: () => ({
			data: {
				checkout_session_id: "cs_mock_0001",
				checkout_url: "https://checkout.stripe.com/c/pay/cs_mock_0001",
			},
		}),
	},

	// Payment methods
	{
		method: "GET",
		match: "/billing/payment-methods/list",
		handler: () => ({
			data: [
				{ ...PAYMENT_METHOD_MAIN, priority: 1, is_main: true },
				PAYMENT_METHOD_BACKUP,
			],
		}),
	},
	{
		method: "GET",
		match: "/billing/payment-methods/",
		handler: () => ({ data: PAYMENT_METHOD_MAIN }),
	},
	{
		method: "POST",
		match: "/billing/payment-methods/setup-intent",
		handler: () => ({
			data: {
				setup_intent_id: "seti_mock_0001",
				client_secret: "seti_mock_0001_secret",
			},
		}),
	},
	{
		method: "POST",
		match: "/billing/payment-methods/setup",
		handler: () => ({
			data: {
				setup_session_id: "cs_mock_setup",
				setup_url: "https://checkout.stripe.com/c/pay/cs_mock_setup",
			},
		}),
	},
	{
		method: "POST",
		match: "/billing/payment-methods/confirm",
		handler: () => ({
			data: { ...PAYMENT_METHOD_MAIN, priority: 1 },
		}),
	},
	{
		method: "POST",
		match: "/billing/payment-methods/backup/confirm",
		handler: () => ({
			data: { ...PAYMENT_METHOD_BACKUP, priority: 2 },
		}),
	},
	{
		method: "POST",
		match: "/billing/payment-methods/backup/reorder",
		handler: (_url, body) => {
			const ordered = Array.isArray(bodyObject(body).ordered_payment_method_uuids)
				? (bodyObject(body).ordered_payment_method_uuids as string[])
				: [];
			return {
				data: ordered.map((uuid, index) => ({
					payment_method_uuid: uuid,
					priority: index + 1,
					card_brand: index === 0 ? "visa" : "mastercard",
					card_last4: index === 0 ? "4242" : "5555",
				})),
			};
		},
	},
	{
		method: "POST",
		match: /^\/billing\/payment-methods\/[^/]+\/make-main$/,
		handler: (url) => ({
			data: {
				payment_method_uuid: url.split("/").at(-2) ?? "pm_mock_0001",
				card_brand: "visa",
				card_last4: "4242",
				card_exp_month: 12,
				card_exp_year: 2030,
				priority: 1,
				is_main: true,
			},
		}),
	},
	{
		method: "POST",
		match: "/billing/payment-methods/",
		handler: (_url, _body) => ({
			data: {
				...PAYMENT_METHOD_BACKUP,
				payment_method_uuid: "pm_mock_0003",
				already_saved: false,
			},
		}),
	},
	{
		method: "DELETE",
		match: /^\/billing\/payment-methods\/[^/]+$/,
		handler: () => ({ data: null }),
	},

	// Invoices
	{
		method: "GET",
		match: "/invoices/export",
		handler: () => ({
			data: "date,invoice_number,status,amount_due\n",
			blob: true,
		}),
	},
	{
		method: "GET",
		match: "/invoices/",
		handler: () => ({
			data: { invoices: INVOICES, total: INVOICES.length, limit: 20, offset: 0 },
		}),
	},
	{
		method: "GET",
		match: /^\/invoices\/[^/]+\/pdf$/,
		handler: () => ({ data: "%PDF-1.4 mock invoice", blob: true }),
	},
	{
		method: "POST",
		match: /^\/invoices\/[^/]+\/pay$/,
		handler: (url) => {
			const invoice = invoiceFromUrl(url);
			return {
				data: {
					...invoice,
					status: "paid",
					display_status: "paid",
					amount_paid: invoice.amount_due,
				},
			};
		},
	},
	{
		method: "GET",
		match: /^\/invoices\/[^/]+$/,
		handler: (url) => ({ data: invoiceFromUrl(url) }),
	},

	// Notification preferences (shared with the settings screen)
	{
		method: "GET",
		match: "/notifications/preferences",
		handler: () => ({ data: NOTIFICATION_SETTINGS }),
	},
	{
		method: "PUT",
		match: "/notifications/preferences",
		handler: (_url, body) => {
			const input = bodyObject(body);
			const existing = new Map(
				NOTIFICATION_SETTINGS.preferences.map((item) => [
					item.notification_type,
					item,
				]),
			);
			if (Array.isArray(input.preferences)) {
				for (const update of input.preferences) {
					if (!update || typeof update !== "object") continue;
					const item = update as Record<string, unknown>;
					if (typeof item.notification_type !== "string") continue;
					const previous = existing.get(item.notification_type);
					existing.set(item.notification_type, {
						notification_type: item.notification_type,
						in_app_enabled:
							typeof item.in_app_enabled === "boolean"
								? item.in_app_enabled
								: (previous?.in_app_enabled ?? true),
						push_enabled:
							typeof item.push_enabled === "boolean"
								? item.push_enabled
								: (previous?.push_enabled ?? true),
						sound:
							typeof item.sound === "string" || item.sound === null
								? (item.sound as string | null)
								: (previous?.sound ?? null),
					});
				}
			}
			const desktop =
				typeof input.desktop_notifications_enabled === "boolean"
					? input.desktop_notifications_enabled
					: NOTIFICATION_SETTINGS.desktop_notifications_enabled;
			const dndInput =
				input.dnd && typeof input.dnd === "object"
					? (input.dnd as Record<string, unknown>)
					: {};
			const volume =
				typeof input.sound_volume === "number"
					? input.sound_volume
					: NOTIFICATION_SETTINGS.sound_volume;
			return {
				data: {
					preferences: [...existing.values()],
					desktop_notifications_enabled: desktop,
					dnd: {
						enabled:
							typeof dndInput.enabled === "boolean"
								? dndInput.enabled
								: NOTIFICATION_SETTINGS.dnd.enabled,
						until: null,
						duration_minutes:
							typeof dndInput.duration_minutes === "number"
								? dndInput.duration_minutes
								: NOTIFICATION_SETTINGS.dnd.duration_minutes,
					},
					sound_volume: volume,
					email: NOTIFICATION_SETTINGS.email,
				},
			};
		},
	},
];

function resolve(method: string, url: string): Route | undefined {
	const path = url.split("?")[0];
	return ROUTES.find(
		(route) =>
			route.method === method &&
			(typeof route.match === "string"
				? route.match === path
				: route.match.test(path)),
	);
}

async function request(
	method: string,
	url: string,
	body?: unknown,
	config?: AxiosRequestConfig,
): Promise<AxiosResponse> {
	const path = url.split("?")[0];
	if (REAL_ROUTES.some((r) => r.method === method && r.path === path)) {
		return apiClient.request({ ...config, method, url, data: body });
	}
	const route = resolve(method, url);
	if (!route) {
		return envelope(
			{ error: `No mock for ${method} ${url}` },
			404,
		) as AxiosResponse;
	}
	const result = route.handler(url, body, config);
	if (result.blob) {
		return blobResponse(
			String(result.data),
			method === "GET" && url.includes("/pdf") ? "application/pdf" : "text/csv",
		);
	}
	return envelope(result.data, result.status ?? 200);
}

/**
 * Axios-shaped instance the billing services are constructed with. Same
 * surface BaseAPIService uses: get / post / put / patch / delete.
 */
export const mockBillingHttp = {
	get: (url: string, config?: AxiosRequestConfig) =>
		request("GET", url, undefined, config),
	post: (url: string, data?: unknown, config?: AxiosRequestConfig) =>
		request("POST", url, data, config),
	put: (url: string, data?: unknown, config?: AxiosRequestConfig) =>
		request("PUT", url, data, config),
	patch: (url: string, data?: unknown, config?: AxiosRequestConfig) =>
		request("PATCH", url, data, config),
	delete: (url: string, config?: AxiosRequestConfig) =>
		request("DELETE", url, undefined, config),
} as unknown as AxiosInstance;
