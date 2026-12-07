import { vi } from "vitest";

export function fakePrisma() {
	return {
		organization: {
			findFirst: vi.fn(),
			findUnique: vi.fn(),
			update: vi.fn(),
		},
		organizationMember: {
			findFirst: vi.fn(),
			findUnique: vi.fn(),
			count: vi.fn(),
		},
		user: { findUnique: vi.fn() },
		plan: { findFirst: vi.fn(), findMany: vi.fn() },
		subscriptionEvent: {
			create: vi.fn(),
			upsert: vi.fn(),
			findMany: vi.fn(),
			count: vi.fn(),
		},
	};
}

export function fakeStripe() {
	return {
		subscriptions: { retrieve: vi.fn(), update: vi.fn(), cancel: vi.fn() },
		subscriptionSchedules: {
			create: vi.fn(),
			update: vi.fn(),
			release: vi.fn(),
			retrieve: vi.fn(),
		},
		invoices: { createPreview: vi.fn() },
		webhooks: { constructEvent: vi.fn() },
		customers: { create: vi.fn() },
		checkout: { sessions: { create: vi.fn() } },
	};
}

export function fakeRedis() {
	return { del: vi.fn() };
}

/* biome-ignore lint/suspicious/noExplicitAny: test builders return loose Stripe/Prisma shapes */
export function plan(overrides: Record<string, any> = {}) {
	return {
		id: "plan-pro",
		serialId: 2,
		slug: "pro",
		name: "Pro",
		monthlyPrice: 20,
		annualPrice: 200,
		isActive: true,
		stripeMonthlyPriceId: "price_pro_m",
		stripeAnnualPriceId: "price_pro_y",
		...overrides,
	};
}

/* biome-ignore lint/suspicious/noExplicitAny: test builders return loose Stripe/Prisma shapes */
export function subscription(overrides: Record<string, any> = {}) {
	return {
		id: "sub_1",
		status: "active",
		customer: "cus_1",
		metadata: {},
		cancel_at_period_end: false,
		items: {
			data: [
				{
					id: "si_1",
					price: { id: "price_pro_m", recurring: { interval: "month" } },
					current_period_start: 1764547200,
					current_period_end: 1767225600,
				},
			],
		},
		...overrides,
	};
}

/** A two-phase schedule as `SubscriptionScheduleService.schedule` leaves it. */
/* biome-ignore lint/suspicious/noExplicitAny: test builders return loose Stripe/Prisma shapes */
export function subscriptionSchedule(overrides: Record<string, any> = {}) {
	return {
		id: "sched_1",
		status: "active",
		metadata: {
			kind: "downgrade",
			organizationId: "org-1",
			targetPlanId: "plan-starter",
			targetInterval: "monthly",
		},
		phases: [
			{ start_date: 1764547200, end_date: 1767225600 },
			{ start_date: 1767225600, end_date: 1769904000 },
		],
		...overrides,
	};
}

/**
 * `current_phase` of a `subscriptionSchedule()` whose change has applied: it
 * is in its last phase, which Stripe keeps active until that phase ends.
 */
export const LAST_PHASE = {
	current_phase: { start_date: 1767225600, end_date: 1769904000 },
};
