import { vi } from "vitest";
import { SYSTEM_ROLE_IDS } from "../../role/role.constants";
import { BillingService } from "../services/billing.service";
import { BillingOrganizationService } from "../services/billing-organization.service";
import { SubscriptionLifecycleService } from "../services/subscription-lifecycle.service";
import { SubscriptionScheduleService } from "../services/subscription-schedule.service";
import { fakePrisma, fakeStripe, plan, subscriptionSchedule } from "./fakes";

export const PERIOD_START = 1764547200;
export const PERIOD_END = 1767225600;

/* Variant ids: free 1, starter 3/4, pro 5/6, business 7/8, enterprise 9. */
const PLANS = [
	plan({
		id: "plan-free",
		slug: "free",
		serialId: 1,
		monthlyPrice: 0,
		annualPrice: 0,
		stripeMonthlyPriceId: null,
		stripeAnnualPriceId: null,
		maxMembers: 1,
	}),
	plan({
		id: "plan-starter",
		name: "Starter",
		slug: "starter",
		serialId: 2,
		monthlyPrice: 10,
		annualPrice: 100,
		stripeMonthlyPriceId: "price_starter_m",
		stripeAnnualPriceId: "price_starter_y",
		maxMembers: 5,
	}),
	plan({ id: "plan-pro", slug: "pro", serialId: 3, maxMembers: null }),
	plan({
		id: "plan-business",
		slug: "business",
		serialId: 4,
		monthlyPrice: 50,
		annualPrice: 500,
		stripeMonthlyPriceId: "price_biz_m",
		stripeAnnualPriceId: "price_biz_y",
		maxMembers: null,
	}),
	plan({
		id: "plan-enterprise",
		slug: "enterprise",
		serialId: 5,
		monthlyPrice: 0,
		annualPrice: 0,
		stripeMonthlyPriceId: null,
		stripeAnnualPriceId: null,
		maxMembers: null,
	}),
];

/* biome-ignore lint/suspicious/noExplicitAny: matches the loose Prisma where shapes used by the services */
function findPlan({ where }: { where: any }) {
	const found = PLANS.find((p) => {
		if (where.serialId !== undefined) return p.serialId === where.serialId;
		if (where.id !== undefined) return p.id === where.id;
		if (where.OR)
			return where.OR.some(
				(c: Record<string, string>) =>
					(c.id && c.id === p.id) ||
					(c.slug && c.slug === p.slug) ||
					(c.stripeMonthlyPriceId &&
						c.stripeMonthlyPriceId === p.stripeMonthlyPriceId) ||
					(c.stripeAnnualPriceId && c.stripeAnnualPriceId === p.stripeAnnualPriceId),
			);
		return false;
	});
	return Promise.resolve(found ?? null);
}

export async function build(opts: { members?: number } = {}) {
	const prisma = fakePrisma();
	const stripe = fakeStripe();
	const history = { record: vi.fn(), list: vi.fn() };
	prisma.user.findUnique.mockResolvedValue({ lastOrgId: "org-1" });
	prisma.organizationMember.findUnique.mockResolvedValue({
		roleId: SYSTEM_ROLE_IDS.OWNER,
	});
	prisma.organizationMember.count.mockResolvedValue(opts.members ?? 2);
	prisma.organization.findUnique.mockResolvedValue({
		id: "org-1",
		stripeSubscriptionId: "sub_1",
		subscriptionStatus: "active",
		subscriptionPeriodEnd: new Date(PERIOD_END * 1000),
		createdAt: new Date("2025-01-01T00:00:00Z"),
		plan: PLANS[2],
	});
	prisma.plan.findFirst.mockImplementation(findPlan);
	stripe.subscriptionSchedules.create.mockResolvedValue({
		id: "sched_new",
		phases: [{ start_date: PERIOD_START, end_date: PERIOD_END }],
	});
	stripe.subscriptionSchedules.update.mockResolvedValue(
		subscriptionSchedule({ id: "sched_new" }),
	);

	const organizations = new BillingOrganizationService(
		prisma as never,
		{
			findOrganizationAndMember: vi.fn(),
		} as never,
	);
	const stripeService = { getClient: () => stripe, isConfigured: () => true };
	const schedules = new SubscriptionScheduleService(
		stripeService as never,
		organizations,
		history as never,
	);
	const sync = { syncOrganizationSubscription: vi.fn().mockResolvedValue(null) };
	const billing = new BillingService(
		prisma as never,
		stripeService as never,
		organizations,
		sync as never,
		schedules,
		history as never,
		{ appUrl: "http://localhost" } as never,
	);
	const lifecycle = new SubscriptionLifecycleService(
		organizations,
		stripeService as never,
		history as never,
		schedules,
		billing,
	);
	return { lifecycle, billing, stripe, history, prisma, sync };
}
