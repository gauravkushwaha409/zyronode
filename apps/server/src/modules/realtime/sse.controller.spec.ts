import { NotFoundException } from "@nestjs/common";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { OrganizationAccessService } from "../../common/organization-access/organization-access.service";
import { SYSTEM_ROLE_IDS } from "../../common/organization-access/system-roles";
import { SseKey } from "../../infrastructure/sse/keys";
import { SseService } from "../../infrastructure/sse/sse.service";
import { agentRoomKey } from "../../shared/widget-events/agent-rooms";
import { SseController } from "./sse.controller";

vi.mock("../../infrastructure/prisma/prisma.service", () => ({
	PrismaService: class {},
}));

const ORG = "org-1";

function role(id: string, ...keys: string[]) {
	return { id, permissions: keys.map((key) => ({ permission: { key } })) };
}

/** A response that records what the browser receives. */
function fakeResponse() {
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
	return {
		res,
		events: () =>
			received
				.map((chunk) => /^event: (.*)$/m.exec(chunk)?.[1])
				.filter((event) => event !== "connected"),
	};
}

describe("SseController.agentStream", () => {
	let sse: SseService;
	const findUnique = vi.fn();

	/** Opens the stream for a member and returns what the browser receives. */
	async function connect(membership: unknown, organizationId = ORG) {
		findUnique.mockResolvedValueOnce(membership);
		const response = fakeResponse();
		const access = new OrganizationAccessService({
			organizationMember: { findUnique },
		} as never);
		const controller = new SseController(sse, {} as never);
		await controller.agentStream(
			await access.getMembership("user-1", organizationId),
			response.res as never,
		);
		return response;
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

describe("SseController.visitorStream", () => {
	let sse: SseService;
	const visitor = { findUnique: vi.fn() };
	const conversation = { findFirst: vi.fn() };

	async function connect(conversationId?: string) {
		const response = fakeResponse();
		const controller = new SseController(sse, {
			visitor,
			conversation,
		} as never);
		await controller.visitorStream(
			"visitor-1",
			conversationId,
			response.res as never,
		);
		return response;
	}

	beforeEach(() => {
		sse = new SseService();
		visitor.findUnique.mockReset().mockResolvedValue({ organizationId: ORG });
		conversation.findFirst.mockReset().mockResolvedValue(null);
	});

	it("delivers messages of this visitor only", async () => {
		const stream = await connect();
		await sse.publish([SseKey.visitor("visitor-1")], "message.created", {});
		await sse.publish([SseKey.visitor("visitor-2")], "message.created", {});
		expect(stream.events()).toEqual(["message.created"]);
	});

	it("keeps agent-only events from the visitor", async () => {
		const stream = await connect();
		await sse.publish([SseKey.visitor("visitor-1")], "visitor.updated", {});
		await sse.publish([SseKey.visitor("visitor-1")], "visitor.assigned", {});
		expect(stream.events()).toEqual([]);
	});

	it("follows a restored conversation that an earlier session started", async () => {
		conversation.findFirst.mockResolvedValue({ id: "conversation-1" });
		const stream = await connect("conversation-1");
		await sse.publish(
			[SseKey.visitor("visitor-old"), SseKey.conversation("conversation-1")],
			"message.created",
			{},
		);
		expect(stream.events()).toEqual(["message.created"]);
		expect(conversation.findFirst).toHaveBeenCalledWith(
			expect.objectContaining({
				where: {
					id: "conversation-1",
					organizationId: ORG,
					deletedAt: null,
				},
			}),
		);
	});

	it("sends an event once when both keys match", async () => {
		conversation.findFirst.mockResolvedValue({ id: "conversation-1" });
		const stream = await connect("conversation-1");
		await sse.publish(
			[SseKey.visitor("visitor-1"), SseKey.conversation("conversation-1")],
			"message.created",
			{},
		);
		expect(stream.events()).toEqual(["message.created"]);
	});

	it("stays open without a conversation that no longer exists", async () => {
		const stream = await connect("deleted");
		await sse.publish([SseKey.conversation("deleted")], "message.created", {});
		await sse.publish([SseKey.visitor("visitor-1")], "message.created", {});
		expect(stream.events()).toEqual(["message.created"]);
	});

	it("rejects an unknown visitor", async () => {
		visitor.findUnique.mockResolvedValue(null);
		await expect(connect()).rejects.toBeInstanceOf(NotFoundException);
	});
});
