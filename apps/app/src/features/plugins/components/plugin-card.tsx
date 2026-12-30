import type { IconName } from "@package/icons";
import { Badge, Button, Icon, Typography } from "@package/ui";

export interface PluginAccount {
	id: string;
	name: string;
	importStatus: "idle" | "running" | "failed";
}

interface PluginCardProps {
	icon: IconName;
	name: string;
	description: string;
	accounts: PluginAccount[];
	/** Shown in place of the button when accounts could not be loaded. */
	error?: string;
	isLoading: boolean;
	isConnecting: boolean;
	onConnect: () => void;
	onSync: (account: PluginAccount) => void;
	onDisconnect: (account: PluginAccount) => void;
}

export function PluginCard({
	icon,
	name,
	description,
	accounts,
	error,
	isLoading,
	isConnecting,
	onConnect,
	onSync,
	onDisconnect,
}: PluginCardProps) {
	const isConnected = accounts.length > 0;

	return (
		<article className="flex flex-col gap-4 rounded-xl border border-gray-100 bg-white-base p-5">
			<div className="flex items-start justify-between">
				<div className="flex size-11 items-center justify-center rounded-lg border border-gray-100">
					<Icon name={icon} size={28} />
				</div>
				{isConnected && (
					<Badge variant="success" size="sm">
						Connected
					</Badge>
				)}
			</div>
			<div className="flex-1 space-y-1">
				<Typography.T1 weight="semibold" className="text-gray-950">
					{name}
				</Typography.T1>
				<Typography.T3 className="text-gray-500">{description}</Typography.T3>
			</div>
			{isConnected && (
				<ul className="divide-y divide-gray-100 border-y border-gray-100">
					{accounts.map((account) => (
						<li
							key={account.id}
							className="flex items-center justify-between gap-3 py-2"
						>
							<div className="min-w-0">
								<Typography.T3 weight="medium" className="truncate text-gray-800">
									{account.name}
								</Typography.T3>
								<div role="status">
									{account.importStatus === "running" && (
										<Typography.T4 className="text-gray-500">
											Importing chats...
										</Typography.T4>
									)}
									{account.importStatus === "failed" && (
										<Typography.T4 className="text-alert-500">
											Import failed. Try Sync again.
										</Typography.T4>
									)}
								</div>
							</div>
							<div className="flex shrink-0 gap-3">
								<button
									type="button"
									className="typo-t4 cursor-pointer text-primary-500 hover:underline disabled:pointer-events-none disabled:opacity-50"
									aria-label={`Sync ${account.name}`}
									disabled={account.importStatus === "running"}
									onClick={() => onSync(account)}
								>
									Sync
								</button>
								<button
									type="button"
									className="typo-t4 cursor-pointer text-alert-500 hover:underline"
									aria-label={`Disconnect ${account.name}`}
									onClick={() => onDisconnect(account)}
								>
									Disconnect
								</button>
							</div>
						</li>
					))}
				</ul>
			)}
			{error ? (
				<Typography.T3 role="alert" className="text-alert-500">
					{error}
				</Typography.T3>
			) : (
				<Button
					size="sm"
					variant={isConnected ? "secondary" : "default"}
					className="w-full"
					aria-label={`Connect ${name}`}
					disabled={isLoading || isConnecting}
					onClick={onConnect}
				>
					{isConnected ? "Connect more Pages" : "Connect"}
				</Button>
			)}
		</article>
	);
}
