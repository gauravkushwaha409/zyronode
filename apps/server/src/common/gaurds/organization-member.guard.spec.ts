import {
	BadRequestException,
	ForbiddenException,
	UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	OrganizationIdFrom,
	type OrganizationIdSource,
} from "../decorator/metadata/organization-id-from.decorator";
import {
	type Membership,
	OrganizationAccessService,
} from "../organization-access/organization-access.service";
import { OrganizationMemberGuard } from "./organization-member.guard";

vi.mock("../../infrastructure/prisma/prisma.service", () => ({
	PrismaService: class {},
}));

const findUnique = vi.fn();
const guard = new OrganizationMemberGuard(
	new Reflector(),
	new OrganizationAccessService({ organizationMember: { findUnique } } as never),
);

function run(source: OrganizationIdSource | undefined, request: object) {
	class TestController {}
	const handler = () => {};
	if (source) OrganizationIdFrom(source)(handler);
	return guard.canActivate({
		getHandler: () => handler,
		getClass: () => TestController,
		switchToHttp: () => ({ getRequest: () => request }),
	} as never);
}

/** A request that names a different organization in every place. */
function request() {
	return {
		user: { id: "user-1" },
		params: { organizationId: "org-param" },
		query: { organizationId: "org-query" } as Record<string, unknown>,
		body: { organizationId: "org-body" },
		cookies: { organization: "org-cookie" },
	};
}

describe("OrganizationMemberGuard", () => {
	beforeEach(() => {
		findUnique.mockReset().mockResolvedValue({
			role: { id: "r1", permissions: [{ permission: { key: "inbox.read" } }] },
		});
	});

	it.each([
		"param",
		"query",
		"body",
		"cookie",
	] as const)("checks only the organization in the declared place: %s", async (source) => {
		const req = request();
		expect(await run(source, req)).toBe(true);
		expect(findUnique.mock.calls.map(([args]) => args.where)).toEqual([
			{
				userId_organizationId: {
					userId: "user-1",
					organizationId: `org-${source}`,
				},
			},
		]);
		expect(req).toHaveProperty("membership.organizationId", `org-${source}`);
	});

	it("attaches the role and its permissions to the request", async () => {
		const req = request() as ReturnType<typeof request> & {
			membership?: Membership;
		};
		await run("query", req);
		expect(req.membership?.roleId).toBe("r1");
		expect(req.membership?.hasPermission("inbox.read")).toBe(true);
		expect(req.membership?.hasPermission("visitors.read")).toBe(false);
	});

	it("rejects a user who is not a member", async () => {
		findUnique.mockResolvedValue(null);
		const req = request();
		await expect(run("query", req)).rejects.toBeInstanceOf(ForbiddenException);
		expect(req).not.toHaveProperty("membership");
	});

	it.each([
		undefined,
		"",
		["org-1", "org-2"],
	])("rejects the organization id %j without a lookup", async (organizationId) => {
		await expect(
			run("query", { ...request(), query: { organizationId } }),
		).rejects.toBeInstanceOf(BadRequestException);
		expect(findUnique).not.toHaveBeenCalled();
	});

	it("rejects a request without a user", async () => {
		await expect(
			run("query", { ...request(), user: undefined }),
		).rejects.toBeInstanceOf(UnauthorizedException);
	});

	it("fails on a route that does not declare the place", async () => {
		await expect(run(undefined, request())).rejects.toThrow(
			"without @OrganizationIdFrom()",
		);
		expect(findUnique).not.toHaveBeenCalled();
	});
});
