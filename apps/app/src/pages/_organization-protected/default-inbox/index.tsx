import { CallProvider } from "@/features/calls";
import {
	Conversation,
	ConversationDetails,
	ConversationList,
	InboxLayout,
} from "@/features/default-inbox";
import { DeleteConversationDialog } from "@/features/default-inbox/components/conversation/delete-conversation-dialog";
import { InboxSocketProvider } from "@/features/default-inbox/providers";
import { useInboxSseEvents } from "@/features/sse";

interface DefaultInboxPageProps {
	organizationId: string;
}

export function DefaultInboxPage({ organizationId }: DefaultInboxPageProps) {
	useInboxSseEvents({ organizationId });

	return (
		<InboxSocketProvider organizationId={organizationId}>
			<CallProvider organizationId={organizationId}>
				<InboxLayout>
					<ConversationList organizationId={organizationId} />
					<Conversation organizationId={organizationId} />
					<ConversationDetails />
				</InboxLayout>
				<DeleteConversationDialog />
			</CallProvider>
		</InboxSocketProvider>
	);
}
