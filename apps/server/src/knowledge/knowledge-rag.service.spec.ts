import { beforeEach, describe, expect, it, vi } from "vitest";
import { KnowledgeRagService } from "./knowledge-rag.service";
import { LangChainService } from "./langchain.service";

vi.mock("../ai/openrouter.client", () => ({ OpenRouterClient: class {} }));
vi.mock("../config", () => ({ aiConfig: {}, databaseConfig: {} }));
vi.mock("./knowledge.repository", () => ({ KnowledgeRepository: class {} }));

describe("KnowledgeRagService file visibility", () => {
	const findPublicFileIds = vi.fn();
	const asRetriever = vi.fn();
	const chat = vi.fn();
	let service: KnowledgeRagService;

	beforeEach(() => {
		vi.resetAllMocks();
		asRetriever.mockReturnValue({
			invoke: async () => [
				{ pageContent: "9 to 5", metadata: { fileName: "hours.pdf" } },
			],
		});
		chat.mockResolvedValue({ text: "9 to 5" });
		const langChainService = Object.assign(
			Object.create(LangChainService.prototype),
			{ vectorStore: { asRetriever } },
		);
		const dependencies = [
			langChainService,
			{ findPublicFileIds },
			{ chat },
		] as unknown as ConstructorParameters<typeof KnowledgeRagService>;
		service = new KnowledgeRagService(...dependencies);
	});

	it("searches only PUBLIC files for a visitor", async () => {
		findPublicFileIds.mockResolvedValue(["public-1", "public-2"]);

		await service.answerQuestion("Hours?", "org-1", "VISITOR");

		expect(findPublicFileIds).toHaveBeenCalledWith("org-1");
		expect(asRetriever).toHaveBeenCalledWith(
			expect.objectContaining({
				filter: {
					organizationId: "org-1",
					fileId: { in: ["public-1", "public-2"] },
				},
			}),
		);
	});

	it("does not search or call the model when a visitor has no PUBLIC files", async () => {
		findPublicFileIds.mockResolvedValue([]);

		const result = await service.answerQuestion("Hours?", "org-1", "VISITOR");

		expect(result.sources).toEqual([]);
		expect(asRetriever).not.toHaveBeenCalled();
		expect(chat).not.toHaveBeenCalled();
	});

	it("searches every file in the organization for an agent", async () => {
		await service.answerQuestion("Hours?", "org-1", "AGENT");

		expect(asRetriever).toHaveBeenCalledWith(
			expect.objectContaining({ filter: { organizationId: "org-1" } }),
		);
	});
});
