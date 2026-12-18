import { Injectable, Logger } from "@nestjs/common";
import { LangChainService } from "./langchain.service";
import { OpenRouterClient } from "../ai/openrouter.client";
import type { OpenRouterMessage } from "../ai/ai.types";

/**
 * RAG (Retrieval-Augmented Generation) service.
 * Retrieves relevant knowledge chunks and generates answers using OpenRouter.
 */
@Injectable()
export class KnowledgeRagService {
	private readonly logger = new Logger(KnowledgeRagService.name);

	constructor(
		private readonly langChainService: LangChainService,
		private readonly openRouterClient: OpenRouterClient,
	) {}

	/**
	 * Answer a question using knowledge base retrieval.
	 */
	async answerQuestion(
		question: string,
		organizationId: string,
	): Promise<{
		answer: string;
		sources: Array<{ fileName: string; content: string }>;
	}> {
		this.logger.log(`Answering question for org ${organizationId}: ${question}`);

		// Step 1: Retrieve relevant chunks from vector store
		const relevantChunks =
			await this.langChainService.retrieveRelevantChunks(
				question,
				organizationId,
			);

		if (relevantChunks.length === 0) {
			return {
				answer:
					"I don't have any information about that in the knowledge base.",
				sources: [],
			};
		}

		// Step 2: Format context for the LLM
		const context = this.langChainService.formatContext(relevantChunks);

		// Step 3: Build the RAG prompt
		const messages: OpenRouterMessage[] = [
			{
				role: "system",
				content: `You are a helpful customer support agent. Answer the question using only the context below. If the context doesn't contain the answer, say you don't know.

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

		this.logger.log(
			`Generated answer with ${relevantChunks.length} sources`,
		);

		return {
			answer: result.text,
			sources,
		};
	}
}