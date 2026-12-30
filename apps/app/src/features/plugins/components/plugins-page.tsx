import { PageHeader, toast } from "@package/ui";
import { PluginCard } from "./plugin-card";

export function PluginsPage() {
	// TODO: start the Facebook login once the server supports it.
	const connectFacebook = () => {
		toast("Facebook connection is not available yet", {
			className: "bg-white-base!",
		});
	};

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
					description="Connect your Facebook Page to receive and answer Messenger chats in your inbox."
					onConnect={connectFacebook}
				/>
			</div>
		</div>
	);
}
