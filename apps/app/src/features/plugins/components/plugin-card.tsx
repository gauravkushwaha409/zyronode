import type { IconName } from "@package/icons";
import { Button, Icon, Typography } from "@package/ui";

interface PluginCardProps {
	icon: IconName;
	name: string;
	description: string;
	onConnect: () => void;
}

export function PluginCard({
	icon,
	name,
	description,
	onConnect,
}: PluginCardProps) {
	return (
		<article className="flex flex-col gap-4 rounded-xl border border-gray-100 bg-white-base p-5">
			<div className="flex size-11 items-center justify-center rounded-lg border border-gray-100">
				<Icon name={icon} size={28} />
			</div>
			<div className="flex-1 space-y-1">
				<Typography.T1 weight="semibold" className="text-gray-950">
					{name}
				</Typography.T1>
				<Typography.T3 className="text-gray-500">{description}</Typography.T3>
			</div>
			<Button
				size="sm"
				className="w-full"
				aria-label={`Connect ${name}`}
				onClick={onConnect}
			>
				Connect
			</Button>
		</article>
	);
}
