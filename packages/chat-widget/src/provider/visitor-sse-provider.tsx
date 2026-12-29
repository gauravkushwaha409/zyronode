import { SseProvider } from "@package/sse";
import { useChatWidgetConfig } from "../config";
import { useVisitorSession } from "./visitor-session-context-provider";
import { WidgetSseListener } from "./widget-sse-listener";

/**
 * The visitor's one SSE stream (GET /api/v1/sse/visitor/:visitorId).
 *
 * It opens before a conversation exists and covers the conversations the
 * visitor starts later, so a new conversation needs no new connection.
 * A conversation restored from localStorage can belong to an earlier visitor
 * (the session cookie was lost or blocked), so its id is sent too.
 *
 * Side-car: renders only the listener, never the widget tree, so a
 * late-arriving visitorId doesn't remount the widget.
 */
export function WidgetVisitorSseProvider({
	isWidgetOpen,
}: {
	isWidgetOpen: boolean;
}) {
	const {
		visitorId,
		conversation: { id: conversationId },
	} = useVisitorSession();
	const config = useChatWidgetConfig();

	if (!visitorId) return null;

	const query = conversationId
		? `?conversationId=${encodeURIComponent(conversationId)}`
		: "";

	return (
		// SseProvider reads its options once: a conversation created later does
		// not reconnect, and the visitor id already covers it.
		<SseProvider
			key={visitorId}
			options={{
				url: `${config.serverUrl}/api/v1/sse/visitor/${visitorId}${query}`,
				withCredentials: false,
				retry: 2000,
				maxRetries: 10,
			}}
		>
			<WidgetSseListener isWidgetOpen={isWidgetOpen} />
		</SseProvider>
	);
}
