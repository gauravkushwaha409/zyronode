import { describe, expect, it, vi } from "vitest";
import { SseKey } from "../../infrastructure/sse/keys";
import { agentRoomKey } from "./agent-rooms";
import { WidgetEventsPublisher } from "./widget-events.publisher";

vi.mock("../../infrastructure/prisma/prisma.service", () => ({
	PrismaService: class {},
}));

function setup(conversation: unknown) {
	const publish = vi.fn();
	const publisher: WidgetEventsPublisher = Object.assign(
		Object.create(WidgetEventsPublisher.prototype),
		{
			sse: { publish },
			prisma: { conversation: { findFirst: async () => conversation } },
			websocketService: { emitToConversation: vi.fn(), emitToOrg: vi.fn() },
		},
	);
	return { publisher, publish };
}

describe("WidgetEventsPublisher message events", () => {
	it("reach the inbox, the visitor and the conversation", async () => {
		const { publisher, publish } = setup({
			organizationId: "org-1",
			visitorId: "visitor-1",
		});

		await publisher.messageUpdated({ conversationId: "c-1", message: {} });

		expect(publish.mock.calls[0][0]).toEqual([
			agentRoomKey("org-1", "inbox"),
			SseKey.visitor("visitor-1"),
			SseKey.conversation("c-1"),
		]);
	});

	it("find the visitor when the caller already knows the organization", async () => {
		const { publisher, publish } = setup({
			organizationId: "org-1",
			visitorId: "visitor-1",
		});

		await publisher.messageUpdated({
			conversationId: "c-1",
			organizationId: "org-1",
			message: {},
		});

		expect(publish.mock.calls[0][0]).toContain(SseKey.visitor("visitor-1"));
	});

	it("skip the visitor when the conversation has none", async () => {
		const { publisher, publish } = setup({
			organizationId: "org-1",
			visitorId: null,
		});

		await publisher.messageUpdated({ conversationId: "c-1", message: {} });

		expect(publish.mock.calls[0][0]).toEqual([
			agentRoomKey("org-1", "inbox"),
			SseKey.conversation("c-1"),
		]);
	});
});
