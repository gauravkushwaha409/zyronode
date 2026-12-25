import { SseProvider } from "@package/sse";
import type { ReactNode } from "react";
import { CONFIG } from "@/config";
import { buildSseUrl } from "@/config/sse";

interface AgentSseProviderProps {
	organizationId: string;
	children: ReactNode;
}

/**
 * Opens the one agent SSE stream of the organization
 * (GET /v1/sse/agent?organizationId=...). It lives in the organization
 * layout; each page subscribes to the events it needs. The server sends
 * only what the agent's role permits.
 * Auth happens through the `access` JWT cookie that the browser
 * attaches automatically (withCredentials).
 */
export function AgentSseProvider({
	organizationId,
	children,
}: AgentSseProviderProps) {
	return (
		// SseProvider reads its options once, so another organization needs a new one.
		<SseProvider
			key={organizationId}
			options={{ url: buildSseUrl(CONFIG.SSE.AGENT_STREAM, { organizationId }) }}
		>
			{children}
		</SseProvider>
	);
}
