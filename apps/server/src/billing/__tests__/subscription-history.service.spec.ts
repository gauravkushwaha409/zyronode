import { beforeEach, describe, expect, it } from "vitest";
import { SubscriptionHistoryService } from "../subscription-history.service";
import { fakePrisma, plan } from "./fakes";

describe("SubscriptionHistoryService", () => {
	let prisma: ReturnType<typeof fakePrisma>;
	let service: SubscriptionHistoryService;

	beforeEach(() => {
		prisma = fakePrisma();
		// biome-ignore lint/suspicious/noExplicitAny: fake prisma
		service = new SubscriptionHistoryService(prisma as any);
	});

	it("record with the same dedupeKey twice writes one row", async () => {
		const input = {
			organizationId: "org-1",
			type: "upgraded" as const,
			dedupeKey: "evt:1",
		};
		await service.record(input);
		await service.record(input);
		expect(prisma.subscriptionEvent.create).not.toHaveBeenCalled();
		expect(prisma.subscriptionEvent.upsert).toHaveBeenCalledTimes(2);
		for (const [arg] of prisma.subscriptionEvent.upsert.mock.calls) {
			expect(arg.where).toEqual({ dedupeKey: "evt:1" });
		}
	});

	it("endpoint fills actor on a webhook-written row", async () => {
		const base = {
			organizationId: "org-1",
			type: "cancelled" as const,
			dedupeKey: "k",
		};
		await service.record({ ...base, actorId: "user-1" });
		await service.record({ ...base, actorId: null });
		const calls = prisma.subscriptionEvent.upsert.mock.calls;
		expect(calls[0][0].update).toEqual({ actorId: "user-1" });
		expect(calls[1][0].update).toEqual({});
	});

	it("record without dedupeKey creates", async () => {
		await service.record({ organizationId: "org-1", type: "created" });
		expect(prisma.subscriptionEvent.create).toHaveBeenCalledTimes(1);
		expect(prisma.subscriptionEvent.upsert).not.toHaveBeenCalled();
	});

	it("list maps plans to variant ids and nulls missing plans", async () => {
		prisma.subscriptionEvent.findMany.mockResolvedValue([
			{
				id: "e1",
				type: "upgraded",
				fromPlanId: "plan-pro",
				fromInterval: "annually",
				toPlanId: "gone",
				toInterval: "monthly",
				actorId: null,
				createdAt: new Date("2026-12-01T00:00:00Z"),
			},
		]);
		prisma.subscriptionEvent.count.mockResolvedValue(1);
		prisma.plan.findMany.mockResolvedValue([plan({ serialId: 3 })]);
		const res = await service.list("org-1", 20, 0);
		expect(prisma.plan.findMany).toHaveBeenCalledTimes(1);
		expect(res).toEqual({
			items: [
				{
					uuid: "e1",
					transition_type: "upgraded",
					from_plan_id: 6,
					to_plan_id: null,
					actor_id: null,
					created_at: "2026-12-01T00:00:00.000Z",
				},
			],
			total: 1,
			limit: 20,
			offset: 0,
		});
	});

	it("list orders with an id tiebreaker and nulls unknown intervals", async () => {
		prisma.subscriptionEvent.findMany.mockResolvedValue([
			{
				id: "e2",
				type: "upgraded",
				fromPlanId: "plan-pro",
				fromInterval: "weekly",
				toPlanId: "plan-pro",
				toInterval: "monthly",
				actorId: null,
				createdAt: new Date("2026-12-01T00:00:00Z"),
			},
		]);
		prisma.subscriptionEvent.count.mockResolvedValue(1);
		prisma.plan.findMany.mockResolvedValue([plan({ serialId: 3 })]);
		const res = await service.list("org-1", 20, 0);
		expect(prisma.subscriptionEvent.findMany).toHaveBeenCalledWith(
			expect.objectContaining({
				orderBy: [{ createdAt: "desc" }, { id: "desc" }],
			}),
		);
		expect(res.items[0].from_plan_id).toBeNull();
		expect(res.items[0].to_plan_id).toBe(5);
	});
});
