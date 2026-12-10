import { describe, expect, it } from "vitest";
import { BillingOrganizationService } from "../services/billing-organization.service";
import { BillingSyncService } from "../billing-sync.service";
import { SubscriptionHistoryService } from "../subscription-history.service";
import { SubscriptionScheduleService } from "../services/subscription-schedule.service";
import { fakePrisma, fakeRedis, fakeStripe, plan, subscription } from "./fakes";

function build() {
	const prisma = fakePrisma();
	const redis = fakeRedis();
	const stripe = fakeStripe();
	const stripeService = {
		getClient: () => stripe,
		webhookSecret: () => "whsec",
	};
	const organizations = new BillingOrganizationService(prisma as never);
	const history = new SubscriptionHistoryService(prisma as never);
	const sync = new BillingSyncService(
		prisma as never,
		redis as never,
		stripeService as never,
		organizations,
		history,
		new SubscriptionScheduleService(
			stripeService as never,
			organizations,
			history,
		),
	);
	return { prisma, redis, stripe, sync };
}

describe("BillingSyncService", () => {
	it("syncOrganizationSubscription mirrors status, period end and plan", async () => {
		const { prisma, sync } = build();
		prisma.organization.findFirst.mockResolvedValue({
			id: "org-1",
			stripeSubscriptionId: "sub_1",
		});
		prisma.organization.findUnique.mockResolvedValue({ members: [] });
		prisma.plan.findFirst.mockResolvedValue(plan());

		const sub = subscription({ status: "unpaid" });
		sub.items.data[0].current_period_end = 1767225600;
		await sync.syncOrganizationSubscription(sub as never);

		expect(prisma.organization.update).toHaveBeenCalledWith({
			where: { id: "org-1" },
			data: expect.objectContaining({
				subscriptionStatus: "past_due",
				subscriptionPeriodEnd: new Date(1767225600000),
				planId: "plan-pro",
			}),
		});
	});
});
