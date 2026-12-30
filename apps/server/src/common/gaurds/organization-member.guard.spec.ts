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
import { getCurrentMembership } from "../organization-access/current-membership";
import { OrganizationAccessService } from "../organization-access/organization-access.service";
import { OrganizationMemberGuard } from "./organization-member.guard";

vi.mock("../../infrastructure/prisma/prisma.service", () => ({
	PrismaService: class {},
}));

const findUnique = vi.fn();
const guard = new OrganizationMemberGuard(
	new Reflector(),
	new OrganizationAccessService({ organizationMember: { findUnique } } as never),
);

function http(request: object) {
	return {
		getType: () => "http",
		switchToHttp: () => ({ getRequest: () => request }),
	};
}

function ws(client: object, data: unknown) {
	return {
		getType: () => "ws",
		switchToWs: () => ({ getClient: () => client, getData: () => data }),
	};
}

function runIn(source: OrganizationIdSource | undefined, context: object) {
	class TestController {}
	const handler = () => {};
	if (source) OrganizationIdFrom(source)(handler);
	return guard.canActivate({
		...context,
		getHandler: () => handler,
		getClass: () => TestController,
	} as never);
}

const run = (source: OrganizationIdSource | undefined, request: object) =>
	runIn(source, http(request));

const membershipOf = (context: object) =>
	getCurrentMembership(context as never);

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
		expect(membershipOf(http(req))?.organizationId).toBe(`org-${source}`);
	});

	it("keeps the role and its permissions for the request", async () => {
		const req = request();
		await run("query", req);
		const membership = membershipOf(http(req));
		expect(membership?.roleId).toBe("r1");
		expect(membership?.hasPermission("inbox.read")).toBe(true);
		expect(membership?.hasPermission("visitors.read")).toBe(false);
	});

	it("rejects a user who is not a member", async () => {
		findUnique.mockResolvedValue(null);
		const req = request();
		await expect(run("query", req)).rejects.toBeInstanceOf(ForbiddenException);
		expect(membershipOf(http(req))).toBeUndefined();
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

	describe("WebSocket messages", () => {
		const agent = { data: { user: { id: "user-1", type: "AGENT" } } };

		it("checks the organization in the message, once per message", async () => {
			const first = ws(agent, { organizationId: "org-1" });
			const second = ws(agent, { organizationId: "org-2" });
			await runIn("body", first);
			await runIn("body", second);
			expect(membershipOf(first)?.organizationId).toBe("org-1");
			expect(membershipOf(second)?.organizationId).toBe("org-2");
		});

		it("ignores a user and a membership that the client puts in the message", async () => {
			const message = ws(
				{ data: { user: { type: "VISITOR" } } },
				{
					organizationId: "org-1",
					user: { id: "user-1" },
					membership: { organizationId: "org-1" },
				},
			);
			await expect(runIn("body", message)).rejects.toBeInstanceOf(
				UnauthorizedException,
			);
			expect(membershipOf(message)).toBeUndefined();
		});

		it.each([
			undefined,
			"text",
			{ organizationId: { not: "" } },
		])("rejects the message %j without a lookup", async (data) => {
			await expect(runIn("body", ws(agent, data))).rejects.toBeInstanceOf(
				BadRequestException,
			);
			expect(findUnique).not.toHaveBeenCalled();
		});
	});
});
