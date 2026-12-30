import type { IconName } from "@package/icons";
import { Badge, Button, Icon, Typography } from "@package/ui";

interface PluginCardProps {
	icon: IconName;
	name: string;
	description: string;
	accounts: { id: string; name: string }[];
	/** Shown in place of the button when accounts could not be loaded. */
	error?: string;
	isLoading: boolean;
	isConnecting: boolean;
	onConnect: () => void;
	onDisconnect: (account: { id: string; name: string }) => void;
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
							<Typography.T3 weight="medium" className="truncate text-gray-800">
								{account.name}
							</Typography.T3>
							<button
								type="button"
								className="typo-t4 shrink-0 cursor-pointer text-alert-500 hover:underline"
								aria-label={`Disconnect ${account.name}`}
								onClick={() => onDisconnect(account)}
							>
								Disconnect
							</button>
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
