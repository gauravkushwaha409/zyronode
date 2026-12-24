import { describe, expect, it, vi } from "vitest";
import { OrganizationService } from "./organization.service";

vi.mock("../../infrastructure/prisma/prisma.service", () => ({
	PrismaService: class {},
}));

describe("OrganizationService.create", () => {
	it("points the current-organization cookie at the new organization", async () => {
		const tx = {
			plan: { findFirst: vi.fn().mockResolvedValue(null) },
			organization: { create: vi.fn().mockResolvedValue({ id: "org-new" }) },
			organizationMember: { create: vi.fn() },
			user: { update: vi.fn() },
		};
		const service: OrganizationService = Object.assign(
			Object.create(OrganizationService.prototype),
			{
				prisma: { $transaction: (run: (client: typeof tx) => unknown) => run(tx) },
				redis: { del: vi.fn() },
				app: { isProduction: false },
			},
		);
		const cookie = vi.fn();

		await service.create({ name: "New org" } as never, "user-1", {
			cookie,
		} as never);

		expect(cookie).toHaveBeenCalledWith(
			"organization",
			"org-new",
			expect.objectContaining({ httpOnly: true, sameSite: "lax" }),
		);
	});
});
