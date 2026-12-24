import { Injectable } from "@nestjs/common";
import type { Prisma } from "../../generated/prisma/client";
import { PrismaService } from "../../infrastructure/prisma/prisma.service";
import { type PlanInterval, planVariantId } from "./plan-variant";

export type SubscriptionEventType =
	| "created"
	| "cancelled"
	| "past_due"
	| "suspended"
	| "recovered"
	| "cancellation_scheduled"
	| "resumed"
	| "trial_started"
	| "trial_extended"
	| "trial_expired"
	| "activated"
	| "trial_converted"
	| "upgraded"
	| "downgrade_scheduled"
	| "downgrade_cancelled"
	| "downgrade_applied"
	| "cycle_switched_to_annual"
	| "cycle_switch_to_monthly_scheduled"
	| "cycle_switch_to_monthly_cancelled"
	| "cycle_switch_to_monthly_applied";

export interface PlanRef {
	planId: string;
	interval: PlanInterval;
}

export interface RecordEventInput {
	organizationId: string;
	type: SubscriptionEventType;
	from?: PlanRef | null;
	to?: PlanRef | null;
	actorId?: string | null;
	metadata?: Prisma.InputJsonValue;
	dedupeKey?: string;
}

export function planChangeKey(
	subscriptionId: string,
	priceId: string,
	periodStart: number,
) {
	return `plan-change:${subscriptionId}:${priceId}:${periodStart}`;
}

export function eventKey(stripeEventId: string) {
	return `evt:${stripeEventId}`;
}

@Injectable()
export class SubscriptionHistoryService {
	constructor(private prisma: PrismaService) {}

	async record(input: RecordEventInput): Promise<void> {
		const data = {
			organizationId: input.organizationId,
			type: input.type,
			fromPlanId: input.from?.planId ?? null,
			fromInterval: input.from?.interval ?? null,
			toPlanId: input.to?.planId ?? null,
			toInterval: input.to?.interval ?? null,
			actorId: input.actorId ?? null,
			metadata: input.metadata,
		};
		if (!input.dedupeKey) {
			await this.prisma.subscriptionEvent.create({ data });
			return;
		}
		await this.prisma.subscriptionEvent.upsert({
			where: { dedupeKey: input.dedupeKey },
			create: { ...data, dedupeKey: input.dedupeKey },
			update: input.actorId ? { actorId: input.actorId } : {},
		});
	}

	async list(organizationId: string, limit: number, offset: number) {
		const [rows, total] = await Promise.all([
			this.prisma.subscriptionEvent.findMany({
				where: { organizationId },
				orderBy: [{ createdAt: "desc" as const }, { id: "desc" as const }],
				take: limit,
				skip: offset,
			}),
			this.prisma.subscriptionEvent.count({ where: { organizationId } }),
		]);
		const planIds = [
			...new Set(rows.flatMap((r) => [r.fromPlanId, r.toPlanId]).filter(Boolean)),
		] as string[];
		const plans = planIds.length
			? await this.prisma.plan.findMany({ where: { id: { in: planIds } } })
			: [];
		const serials = new Map(plans.map((p) => [p.id, p.serialId]));
		const variant = (planId: string | null, interval: string | null) => {
			const serial = planId ? serials.get(planId) : undefined;
			if (serial === undefined) return null;
			if (interval !== "monthly" && interval !== "annually") return null;
			return planVariantId(serial, interval);
		};
		return {
			items: rows.map((r) => ({
				uuid: r.id,
				transition_type: r.type as SubscriptionEventType,
				from_plan_id: variant(r.fromPlanId, r.fromInterval),
				to_plan_id: variant(r.toPlanId, r.toInterval),
				actor_id: r.actorId,
				created_at: r.createdAt.toISOString(),
			})),
			total,
			limit,
			offset,
		};
	}
}
