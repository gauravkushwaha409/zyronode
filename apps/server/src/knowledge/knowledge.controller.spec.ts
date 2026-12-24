import { beforeEach, describe, expect, it, vi } from "vitest";
import { AiBehaviorService } from "../ai-behavior/ai-behavior.service";
import { KnowledgeController } from "./knowledge.controller";

vi.mock("../generated/prisma/client", () => ({
	AiParticipationMode: { AI_FIRST: "AI_FIRST" },
}));
vi.mock("../prisma/prisma.service", () => ({ PrismaService: class {} }));
vi.mock("./knowledge.service", () => ({ KnowledgeService: class {} }));
vi.mock("./knowledge-rag.service", () => ({ KnowledgeRagService: class {} }));

describe("KnowledgeController.ask master toggle", () => {
	const answerQuestion = vi.fn();
	const findSettings = vi.fn();
	let controller: KnowledgeController;

	beforeEach(() => {
		vi.resetAllMocks();
		const prisma = {
			organizationMember: {
				findUnique: vi.fn().mockResolvedValue({ id: "member-1" }),
			},
			aiBehaviorSettings: { findUnique: findSettings },
		};
		const dependencies = [
			{},
			{ answerQuestion },
			new AiBehaviorService(prisma as never),
			prisma,
		] as unknown as ConstructorParameters<typeof KnowledgeController>;
		controller = new KnowledgeController(...dependencies);
	});

	it("is refused while the toggle is off", async () => {
		findSettings.mockResolvedValue({ masterEnabled: false });

		await expect(
			controller.ask("org-1", { question: "Hours?" }, "user-1"),
		).rejects.toMatchObject({
			status: 403,
			response: { error_code: "AI_DISABLED" },
		});
		expect(answerQuestion).not.toHaveBeenCalled();
	});

	it("answers while the toggle is on", async () => {
		findSettings.mockResolvedValue({ masterEnabled: true });

		await controller.ask("org-1", { question: "Hours?" }, "user-1");

		expect(answerQuestion).toHaveBeenCalledWith("Hours?", "org-1", "AGENT");
	});
});
