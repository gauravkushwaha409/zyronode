import type { Job } from "bullmq";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AiReplyProcessor } from "./ai-reply.processor";
import { AI_REPLY_JOB } from "./constants/ai-reply.constants";

vi.mock("../ai-behavior/ai-behavior.service", () => ({
	AiBehaviorService: class {},
}));
vi.mock("../inbox/conversation-cache.service", () => ({
	ConversationCacheService: class {},
}));
vi.mock("../knowledge/knowledge-rag.service", () => ({
	KnowledgeRagService: class {},
}));
vi.mock("../prisma/prisma.service", () => ({ PrismaService: class {} }));
vi.mock("../visitor/events/widget-events.publisher", () => ({
	WidgetEventsPublisher: class {},
}));

const job = {
	name: AI_REPLY_JOB,
	data: {
		conversationId: "conv-1",
		messageId: "msg-1",
		organizationId: "org-1",
	},
} as Job;

describe("AiReplyProcessor master toggle", () => {
	const getEffectiveSettings = vi.fn();
	const answerQuestion = vi.fn();
	const createMessage = vi.fn();
	const messageCreated = vi.fn();
	let processor: AiReplyProcessor;

	beforeEach(() => {
		vi.resetAllMocks();
		const trigger = { id: "msg-1", content: "What are your hours?" };
		answerQuestion.mockResolvedValue({
			answer: "9 to 5",
			sources: [{ fileName: "hours.pdf", content: "9 to 5" }],
		});
		createMessage.mockResolvedValue({ id: "msg-2" });

		const dependencies = [
			{
				message: {
					findUnique: vi.fn().mockResolvedValue(trigger),
					findFirst: vi.fn().mockResolvedValue(trigger),
					create: createMessage,
				},
				conversation: { update: vi.fn() },
			},
			{ getEffectiveSettings },
			{ answerQuestion },
			{ deleteDetail: vi.fn() },
			{ messageCreated },
		] as unknown as ConstructorParameters<typeof AiReplyProcessor>;
		processor = new AiReplyProcessor(...dependencies);
	});

	it("does not reply when the master toggle is off, even in AI_FIRST mode", async () => {
		getEffectiveSettings.mockResolvedValue({
			masterEnabled: false,
			participationMode: "AI_FIRST",
		});

		await processor.process(job);

		expect(answerQuestion).not.toHaveBeenCalled();
		expect(createMessage).not.toHaveBeenCalled();
		expect(messageCreated).not.toHaveBeenCalled();
	});

	it("replies when the master toggle is on in AI_FIRST mode", async () => {
		getEffectiveSettings.mockResolvedValue({
			masterEnabled: true,
			participationMode: "AI_FIRST",
		});

		await processor.process(job);

		expect(answerQuestion).toHaveBeenCalledWith(
			"What are your hours?",
			"org-1",
			"VISITOR",
		);
		expect(createMessage).toHaveBeenCalledOnce();
		expect(messageCreated).toHaveBeenCalledOnce();
	});
});
