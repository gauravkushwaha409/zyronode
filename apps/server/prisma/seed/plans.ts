import type { Prisma, PrismaClient } from "../../src/generated/prisma/client";

/**
 * Default plan catalog. The lowercase name "free" matters: the billing
 * service treats plans listed in SINGLE_INTERVAL_PLAN_SLUGS as monthly-only.
 */
const PLANS: Prisma.PlanUncheckedCreateInput[] = [
	{
		name: "free",
		description: "Free forever plan for getting started with Zyronode.",
		monthlyPrice: 0,
		annualPrice: 0,
		isDefault: true,
		isActive: true,
		isTrial: false,
	},
];

/**
 * Idempotently ensures the default plan catalog exists. Existing plans are
 * never modified so admin customizations (pricing, deactivation, default
 * flag) survive re-seeding.
 */
export async function seedPlans(prisma: PrismaClient) {
	let created = 0;
	let skipped = 0;

	for (const plan of PLANS) {
		const existing = await prisma.plan.findFirst({
			where: { name: plan.name },
		});

		if (existing) {
			skipped += 1;
			continue;
		}

		await prisma.plan.create({ data: plan });
		created += 1;
	}

	return { created, skipped };
}
