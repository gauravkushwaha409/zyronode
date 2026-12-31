import { Injectable, Logger } from "@nestjs/common";
import { OpenRouterClient } from "@/modules/ai/llm/openrouter.client";
import type { OpenRouterMessage } from "@/modules/ai/llm/openrouter.types";
import { AI_HANDOFF_COPY } from "./constants/knowledge.constants";
import { LangChainService } from "./langchain.service";
import { KnowledgeRepository } from "./repository";

/** Who will read the answer. Visitors must never see INTERNAL files. */
export type KnowledgeAudience = "VISITOR" | "AGENT";

/**
 * RAG (Retrieval-Augmented Generation) service.
 * Retrieves relevant knowledge chunks and generates answers using OpenRouter.
 */
@Injectable()
export class KnowledgeRagService {
	private readonly logger = new Logger(KnowledgeRagService.name);

	constructor(
		private readonly langChainService: LangChainService,
		private readonly knowledgeRepository: KnowledgeRepository,
		private readonly openRouterClient: OpenRouterClient,
	) {}

	/**
	 * Answer a question using knowledge base retrieval. Visitors are answered
	 * from PUBLIC files only. Visibility is read from the database on every
	 * question, so changing it takes effect without re-indexing.
	 */
	async answerQuestion(
		question: string,
		organizationId: string,
		audience: KnowledgeAudience,
	): Promise<{
		answer: string;
		sources: Array<{ fileName: string; content: string }>;
	}> {
		this.logger.log(`Answering question for org ${organizationId}: ${question}`);

		// Step 1: Retrieve relevant chunks from vector store
		const allowedFileIds =
			audience === "VISITOR"
				? await this.knowledgeRepository.findPublicFileIds(organizationId)
				: undefined;
		const relevantChunks = await this.langChainService.retrieveRelevantChunks(
			question,
			organizationId,
			allowedFileIds,
		);

		if (relevantChunks.length === 0) {
			return {
				answer: "I don't have any information about that in the knowledge base.",
				sources: [],
			};
		}

		// Step 2: Format context for the LLM
		const context = this.langChainService.formatContext(relevantChunks);

		// Step 3: Build the RAG prompt
		const messages: OpenRouterMessage[] = [
			{
				role: "system",
				// Handoff copy is shared with the AI auto-reply pipeline
				// (knowledge.constants) so visitors always get the same
				// sentence when the knowledge base cannot answer.
				content: `You are a helpful customer support agent. Answer the question using only the context below. If the context doesn't contain the answer, reply with exactly this sentence and nothing else: "${AI_HANDOFF_COPY}" Never mention the context, documents, or that you don't know.

Context:
${context}`,
			},
			{
				role: "user",
				content: question,
			},
		];

		// Step 4: Call OpenRouter to generate the answer
		const result = await this.openRouterClient.chat(messages, {
			maxTokens: 1000,
			temperature: 0.3,
		});

		// Step 5: Extract sources from the retrieved chunks
		const sources = relevantChunks.map((chunk) => ({
			fileName: (chunk.metadata.fileName as string) ?? "unknown",
			content: chunk.pageContent.slice(0, 200), // First 200 chars as preview
		}));

		this.logger.log(`Generated answer with ${relevantChunks.length} sources`);

		return {
			answer: result.text,
			sources,
		};
	}
}
