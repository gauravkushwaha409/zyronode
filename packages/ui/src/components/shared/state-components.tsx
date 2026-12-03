import { Icon } from "../icons";
import { Typography } from "./typography";

interface LoadingStateProps {
	message?: string;
}

interface ErrorStateProps {
	message: string;
	error?: string;
}

export function LoadingState({ message = "Loading..." }: LoadingStateProps) {
	return (
		<div className="flex items-center justify-center py-20">
			<Typography.T3 className="text-gray-500">{message}</Typography.T3>
		</div>
	);
}

export function ErrorState({ message, error }: ErrorStateProps) {
	return (
		<div className="flex items-center justify-center py-20">
			<div className="text-center space-y-3">
				<div className="flex items-center justify-center w-14 h-14 rounded-full bg-alert-50 mx-auto">
					<Icon name="alert" size={24} className="text-alert-500" />
				</div>
				<Typography.T3 weight="semibold" className="text-gray-900">
					{message}
				</Typography.T3>
				{error && (
					<Typography.T5 className="text-gray-500 max-w-xs mx-auto">
						{error}
					</Typography.T5>
				)}
			</div>
		</div>
	);
}
