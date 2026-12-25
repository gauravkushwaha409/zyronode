import { ForbiddenException } from "@nestjs/common";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SseKey } from "../../infrastructure/sse/keys";
import { SseService } from "../../infrastructure/sse/sse.service";
import { agentRoomKey } from "../../shared/widget-events/agent-rooms";
import { SYSTEM_ROLE_IDS } from "../organization/role/role.constants";
import { SseController } from "./sse.controller";

vi.mock("../../infrastructure/prisma/prisma.service", () => ({
	PrismaService: class {},
}));

const ORG = "org-1";

function role(id: string, ...keys: string[]) {
	return { id, permissions: keys.map((key) => ({ permission: { key } })) };
}

describe("SseController.agentStream", () => {
	let sse: SseService;
	const findUnique = vi.fn();

	/** Opens the stream for a member and returns what the browser receives. */
	async function connect(membership: unknown, organizationId = ORG) {
		findUnique.mockResolvedValueOnce(membership);
		const onClose: (() => void)[] = [];
		const received: string[] = [];
		const res = {
			setHeader: vi.fn(),
			write: (chunk: string) => received.push(chunk),
			on: (_event: string, handler: () => void) => onClose.push(handler),
			end: vi.fn(() => {
				for (const handler of onClose) handler();
			}),
		};
		const controller = new SseController(sse, {
			organizationMember: { findUnique },
		} as never);
		await controller.agentStream(organizationId, "user-1", res as never);
		return {
			res,
			events: () =>
				received
					.map((chunk) => /^event: (.*)$/m.exec(chunk)?.[1])
					.filter((event) => event !== "connected"),
		};
	}

	async function publishToEveryRoom() {
		await sse.publish([agentRoomKey(ORG, "inbox")], "message.created", {});
		await sse.publish([agentRoomKey(ORG, "visitors")], "visitor.updated", {});
	}

	beforeEach(() => {
		sse = new SseService();
	});

	it("delivers only the rooms the role has permission for", async () => {
		const inbox = await connect({ role: role("r1", "inbox.read") });
		const visitors = await connect({ role: role("r2", "visitors.read") });
		const both = await connect({
			role: role("r3", "inbox.read", "visitors.read"),
		});

		await publishToEveryRoom();

		expect(inbox.events()).toEqual(["message.created"]);
		expect(visitors.events()).toEqual(["visitor.updated"]);
		expect(both.events()).toEqual(["message.created", "visitor.updated"]);
	});

	it("gives the owner every room, whatever permissions are stored", async () => {
		const owner = await connect({ role: role(SYSTEM_ROLE_IDS.OWNER) });
		await publishToEveryRoom();
		expect(owner.events()).toEqual(["message.created", "visitor.updated"]);
	});

	it("delivers nothing to a member without a role", async () => {
		const member = await connect({ role: null });
		await publishToEveryRoom();
		expect(member.events()).toEqual([]);
	});

	it("does not deliver another organization's events", async () => {
		const owner = await connect({ role: role(SYSTEM_ROLE_IDS.OWNER) });
		await sse.publish([agentRoomKey("org-2", "inbox")], "message.created", {});
		expect(owner.events()).toEqual([]);
	});

	it("rejects a user who is not a member", async () => {
		await expect(connect(null)).rejects.toBeInstanceOf(ForbiddenException);
	});

	it("closes the connections of a role when that role changes", async () => {
		const changed = await connect({ role: role("r1", "inbox.read") });
		const other = await connect({ role: role("r2", "inbox.read") });

		sse.disconnect([SseKey.role(ORG, "r1")]);
		await publishToEveryRoom();

		expect(changed.res.end).toHaveBeenCalledOnce();
		expect(changed.events()).toEqual([]);
		expect(other.events()).toEqual(["message.created"]);
	});

	it("does not close another organization's connections for a shared role", async () => {
		const owner = { role: role(SYSTEM_ROLE_IDS.OWNER) };
		const here = await connect(owner);
		const elsewhere = await connect(owner, "org-2");

		sse.disconnect([SseKey.role(ORG, SYSTEM_ROLE_IDS.OWNER)]);

		expect(here.res.end).toHaveBeenCalledOnce();
		expect(elsewhere.res.end).not.toHaveBeenCalled();
	});
});
