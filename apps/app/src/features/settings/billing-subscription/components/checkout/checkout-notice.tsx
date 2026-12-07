import { Button, Icon, Typography } from "@package/ui";
import type { ReactNode } from "react";

/** Full-width centred state used for checkout errors and outcomes. */
export function CheckoutNotice({
	tone = "neutral",
	title,
	description,
	actionLabel,
	onAction,
	children,
}: {
	tone?: "neutral" | "success" | "error" | "pending";
	title: string;
	description?: string;
	actionLabel?: string;
	onAction?: () => void;
	children?: ReactNode;
}) {
	return (
		<div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 text-center">
			{tone === "pending" ? (
				<Icon name="load" size={32} className="animate-spin text-primary-500" />
			) : (
				<span
					className={
						tone === "success"
							? "flex size-14 items-center justify-center rounded-full bg-success-50"
							: "flex size-14 items-center justify-center rounded-full bg-gray-50"
					}
				>
					<Icon
						name={tone === "success" ? "tick" : "close"}
						size={24}
						className={
							tone === "success"
								? "text-success-600"
								: tone === "error"
									? "text-alert-500"
									: "text-gray-400"
						}
					/>
				</span>
			)}
			<Typography.H5 weight="semibold" className="text-gray-950">
				{title}
			</Typography.H5>
			{description && (
				<Typography.T4 className="max-w-sm text-gray-500">
					{description}
				</Typography.T4>
			)}
			{children}
			{actionLabel && onAction && (
				<Button onClick={onAction}>{actionLabel}</Button>
			)}
		</div>
	);
}
