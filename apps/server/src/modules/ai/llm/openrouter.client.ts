import {
	BadGatewayException,
	Inject,
	Injectable,
	Logger,
	ServiceUnavailableException,
} from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import { OpenRouter } from "@openrouter/sdk";
import { aiConfig } from "../../../config";
import type {
	OpenRouterMessage,
	OpenRouterResult,
	OpenRouterUsage,
} from "./openrouter.types";

@Injectable()
export class OpenRouterClient {
	private readonly logger = new Logger(OpenRouterClient.name);

	constructor(
		@Inject(aiConfig.KEY) private readonly ai: ConfigType<typeof aiConfig>,
	) {}

	async chat(
		messages: OpenRouterMessage[],
		options?: { maxTokens?: number; temperature?: number },
	): Promise<OpenRouterResult> {
		if (!this.ai.enabled) {
			throw new ServiceUnavailableException("AI features are disabled");
		}

		const { apiKey, model, fallbackModels, siteUrl, appName, baseUrl } =
			this.ai.openRouter;
		if (!apiKey) {
			throw new ServiceUnavailableException("AI is not configured");
		}

		const maxTokens = options?.maxTokens ?? this.ai.maxOutputTokens;

		const instructions = messages
			.filter((message) => message.role === "system")
			.map((message) => message.content)
			.join("\n\n");
		const input = messages
			.filter((message) => message.role !== "system")
			.map((message) => ({ role: message.role, content: message.content }));

		const client = new OpenRouter({
			apiKey,
			httpReferer: siteUrl,
			appTitle: appName,
			serverURL: baseUrl,
			timeoutMs: this.ai.timeoutMs,
		});

		for (let attempt = 0; attempt < 2; attempt += 1) {
			try {
				const response = await client.responses.send({
					responsesRequest: {
						model,
						...(fallbackModels.length ? { models: fallbackModels } : {}),
						...(instructions ? { instructions } : {}),
						input,
						maxOutputTokens: maxTokens,
						temperature: options?.temperature ?? 0.4,
					},
				});

				if (!("output" in response)) {
					throw new BadGatewayException(
						"AI provider returned an unexpected response",
					);
				}
				if (response.status !== "completed") {
					throw new BadGatewayException(
						response.error?.message ?? `AI response ended as ${response.status}`,
					);
				}

				const message = response.output.find((item) => item.type === "message");
				const text = message?.content
					?.filter((part) => part.type === "output_text")
					.map((part) => part.text)
					.join("")
					.trim();
				if (!text) {
					throw new BadGatewayException("AI provider returned an empty response");
				}

				const usage: OpenRouterUsage | undefined = response.usage
					? {
							prompt_tokens: response.usage.inputTokens,
							completion_tokens: response.usage.outputTokens,
							total_tokens: response.usage.totalTokens,
							cost: response.usage.cost ?? undefined,
						}
					: undefined;

				return {
					text,
					model: response.model ?? model,
					usage,
				};
			} catch (error) {
				if (
					error instanceof ServiceUnavailableException ||
					error instanceof BadGatewayException
				) {
					throw error;
				}

				const status = (error as { statusCode?: number } | null)?.statusCode;
				const transient = status === undefined || status === 429 || status >= 500;
				if (attempt === 0 && transient) {
					this.logger.warn(
						`OpenRouter request failed, retrying: ${
							error instanceof Error ? error.message : "unknown error"
						}`,
					);
					continue;
				}

				this.logger.error(
					`OpenRouter request failed: ${
						error instanceof Error ? error.message : "unknown error"
					}`,
				);
				throw new ServiceUnavailableException("AI provider is unavailable");
			}
		}

		throw new ServiceUnavailableException("AI provider is unavailable");
	}
}
