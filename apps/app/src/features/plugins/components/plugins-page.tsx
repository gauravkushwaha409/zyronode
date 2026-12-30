import { ConfirmationDialog, PageHeader } from "@package/ui";
import { useState } from "react";
import { useChannelsQuery } from "../hooks/use-channels.query";
import { useDisconnectChannelMutation } from "../hooks/use-disconnect-channel.mutation";
import { useFacebookLoginResult } from "../hooks/use-facebook-login-result";
import { useImportChatsMutation } from "../hooks/use-import-chats.mutation";
import { useRefreshInboxAfterImport } from "../hooks/use-refresh-inbox-after-import";
import { useStartFacebookLoginMutation } from "../hooks/use-start-facebook-login.mutation";
import { type PluginAccount, PluginCard } from "./plugin-card";

export function PluginsPage({ organizationId }: { organizationId: string }) {
	useFacebookLoginResult();
	const channels = useChannelsQuery(organizationId);
	const facebookLogin = useStartFacebookLoginMutation(organizationId);
	const importChats = useImportChatsMutation(organizationId);
	const disconnect = useDisconnectChannelMutation(organizationId);
	const [toDisconnect, setToDisconnect] = useState<PluginAccount | null>(null);

	const connections = channels.data?.data.data ?? [];
	useRefreshInboxAfterImport(organizationId, channels.data?.data.data);

	return (
		<div className="h-full space-y-6 overflow-y-auto p-6">
			<PageHeader
				title="Plugins"
				description="Connect other platforms and answer their chats from your inbox"
				descriptionClassName="w-auto"
			/>
			<div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] gap-4">
				<PluginCard
					icon="facebook"
					name="Facebook"
					description="Connect your Facebook Page to see and answer its Messenger chats in your inbox."
					accounts={connections.filter(({ channel }) => channel === "messenger")}
					error={
						channels.isError
							? channels.error.response?.data?.error || "Could not load connections"
							: undefined
					}
					isLoading={channels.isLoading}
					isConnecting={facebookLogin.isPending}
					onConnect={() => facebookLogin.mutate()}
					onSync={({ id }) => importChats.mutate(id)}
					onDisconnect={setToDisconnect}
				/>
			</div>
			<ConfirmationDialog
				open={!!toDisconnect}
				onOpenChange={(open) => {
					if (!open) setToDisconnect(null);
				}}
				title="Disconnect Page?"
				description={toDisconnect?.name}
				paragraph="Messenger chats of this Page can no longer be synced. Chats already in your inbox stay there. You can connect the Page again later."
				variant="alert"
				confirmLabel="Disconnect"
				isPending={disconnect.isPending}
				pendingText="Disconnecting..."
				onConfirm={() => {
					if (!toDisconnect) return;
					disconnect.mutate(toDisconnect.id, {
						onSettled: () => setToDisconnect(null),
					});
				}}
			/>
		</div>
	);
}
