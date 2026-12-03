import { registerAs } from "@nestjs/config";
import { parseList } from "./env.util";

// `openrouter/free` routes to whichever free model is available right now.
// Override with OPENROUTER_MODEL to pin a specific `:free` model.
const DEFAULT_MODEL = "openrouter/free";

export const aiConfig = registerAs("ai", () => ({
	enabled: process.env.AI_ENABLED !== "false",
	/** Recent messages sent when suggesting a reply, clamped to 1..20. */
	maxHistoryMessages: Math.min(
		Math.max(Number(process.env.AI_MAX_HISTORY_MESSAGES) || 6, 1),
		20,
	),
	maxOutputTokens: Number(process.env.AI_MAX_OUTPUT_TOKENS) || 800,
	timeoutMs: Number(process.env.AI_TIMEOUT_MS) || 30_000,
	openRouter: {
		apiKey: process.env.OPENROUTER_API_KEY,
		model: process.env.OPENROUTER_MODEL ?? DEFAULT_MODEL,
		fallbackModels: parseList(process.env.OPENROUTER_FALLBACK_MODELS),
		siteUrl: process.env.OPENROUTER_SITE_URL || undefined,
		appName: process.env.OPENROUTER_APP_NAME || undefined,
		baseUrl: process.env.OPENROUTER_BASE_URL || undefined,
	},
}));
