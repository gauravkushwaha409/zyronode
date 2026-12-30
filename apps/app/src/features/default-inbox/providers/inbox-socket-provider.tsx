import { useQueryClient } from "@package/query";
import {
	SOCKET_NAMESPACES,
	useChannel,
	useEvent,
	WebSocketProvider,
} from "@package/websocket";
import { useCallback, useMemo } from "react";
import { getAgentSocketUrl } from "@/config/socket";
import {
	type MessageCreatedEvent,
	updateConversationDetailOnMessageCreated,
	updateConversationListOnMessageCreated,
	updateMessageListOnMessageCreated,
} from "../realtime";

interface InboxSocketProviderProps {
	organizationId: string;
	children: React.ReactNode;
}

function InboxSocketEvents({ organizationId }: { organizationId: string }) {
	const queryClient = useQueryClient();

	// A new object on each render would join again each time.
	const channel = useMemo(() => ({ organizationId }), [organizationId]);
	useChannel("agent:join", channel);

	useEvent<MessageCreatedEvent>(
		"message:new",
		useCallback(
			(data) => {
				updateMessageListOnMessageCreated(queryClient, data);
				updateConversationDetailOnMessageCreated(queryClient, organizationId, data);
				updateConversationListOnMessageCreated(queryClient, organizationId, data);
			},
			[queryClient, organizationId],
		),
	);

	return null;
}

export function InboxSocketProvider({
	organizationId,
	children,
}: InboxSocketProviderProps) {
	const token =
		typeof window !== "undefined" ? localStorage.getItem("token") : null;
	console.log(
		"inbox socket url:",
		getAgentSocketUrl(SOCKET_NAMESPACES.AGENT_INBOX),
	);
	return (
		<WebSocketProvider
			options={{
				url: getAgentSocketUrl(SOCKET_NAMESPACES.AGENT_INBOX),
				transports: ["websocket"],
				reconnection: true,
				reconnectionAttempts: 10,
				reconnectionDelay: 1000,
				withCredentials: true,
			}}
			// The server accepts the login cookie only from a client that says this.
			auth={{ token, type: "AGENT" }}
		>
			<InboxSocketEvents organizationId={organizationId} />
			{children}
		</WebSocketProvider>
	);
}
