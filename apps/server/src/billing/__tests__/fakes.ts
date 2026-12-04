import { vi } from "vitest";

export function fakePrisma() {
	return {
		organization: {
			findFirst: vi.fn(),
			findUnique: vi.fn(),
			update: vi.fn(),
		},
		organizationMember: { findFirst: vi.fn(), findUnique: vi.fn() },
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
		subscriptions: { retrieve: vi.fn(), update: vi.fn() },
		invoices: { createPreview: vi.fn() },
		webhooks: { constructEvent: vi.fn() },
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
