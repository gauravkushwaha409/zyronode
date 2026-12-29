import * as bcryptjs from "bcryptjs";
import type { PrismaClient } from "../../src/generated/prisma/client";
import { SYSTEM_ROLE_IDS } from "../../src/modules/organization/role/role.constants";
import { getUserConfig } from "./config";
import { seedPlans } from "./plans";

export async function seedUser(prisma: PrismaClient) {
	const config = getUserConfig();
	const password = await bcryptjs.hash(config.password, 10);

	// Ensure the default plan catalog exists so the organization below can
	// be assigned a plan.
	await seedPlans(prisma);

	const user = await prisma.user.upsert({
		where: { email: config.email },
		update: {
			password,
			firstName: config.firstName,
			lastName: config.lastName,
			isEmailVerified: true,
			isOnboarded: true,
		},
		create: {
			email: config.email,
			password,
			firstName: config.firstName,
			lastName: config.lastName,
			isEmailVerified: true,
			isOnboarded: true,
		},
	});

	// Create an organization for the user
	const defaultPlan = await prisma.plan.findFirst({
		where: { isDefault: true, isActive: true },
	});

	const org = await prisma.organization.create({
		data: {
			name: `${config.firstName}'s Organization`,
			...(defaultPlan && { plan: { connect: { id: defaultPlan.id } } }),
			members: {
				create: {
					userId: user.id,
					roleId: SYSTEM_ROLE_IDS.OWNER,
				},
			},
		},
	});

	await prisma.user.update({
		where: { id: user.id },
		data: { lastOrgId: org.id },
	});

	return { user, config };
}
