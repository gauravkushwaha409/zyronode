import type { IconName } from "@package/icons";
import { Icon, Typography } from "@package/ui";
import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { cn } from "#lib/utils";

// ─── Alert Variants ─────────────────────────────────────────────────────────────
const alertVariants = cva(
	"flex w-full items-start gap-2 border text-gray-800",
	{
		variants: {
			level: {
				info: "border-info-border bg-info-fill",
				success: "border-green-border bg-green-fill",
				warning: "border-orange-border bg-orange-fill",
				error: "border-alert-100 bg-alert-25",
			},
			layout: {
				inline: "rounded-[6px] p-3",
				banner: "w-full rounded-none border-x-0 p-4",
			},
		},
		defaultVariants: {
			level: "info",
			layout: "inline",
		},
	},
);

// ─── Icon Variants ──────────────────────────────────────────────────────────────
const alertIconVariants = cva("shrink-0", {
	variants: {
		level: {
			info: "text-info-primary",
			success: "text-green-primary",
			warning: "text-orange-primary",
			error: "text-alert-600",
		},
	},
	defaultVariants: {
		level: "info",
	},
});

const levelIconMap: Record<NonNullable<AlertProps["level"]>, IconName> = {
	info: "alert",
	success: "checkmark",
	warning: "alert",
	error: "alert",
};

// ─── Alert Props ────────────────────────────────────────────────────────────────
export interface AlertProps
	extends Omit<React.ComponentProps<"div">, "title">,
		VariantProps<typeof alertVariants> {
	title: React.ReactNode;
	description?: React.ReactNode;
	action?: React.ReactNode;
	onDismiss?: () => void;
}

// ─── Alert Component ────────────────────────────────────────────────────────────
function Alert({
	className,
	level = "info",
	layout = "inline",
	title,
	description,
	action,
	onDismiss,
	...props
}: AlertProps) {
	return (
		<div
			role="alert"
			data-slot="alert"
			data-level={level}
			data-layout={layout}
			className={cn(alertVariants({ level, layout }), className)}
			{...props}
		>
			<Icon
				name={levelIconMap[level ?? "info"]}
				size={20}
				className={cn(alertIconVariants({ level }))}
			/>

			<div className="flex flex-1 flex-col gap-1">
				<Typography.T3 weight="semibold" className="text-gray-950">
					{title}
				</Typography.T3>
				{description && (
					<Typography.T3 className="text-gray-600">{description}</Typography.T3>
				)}
				{action && <div className="mt-1">{action}</div>}
			</div>

			{onDismiss && (
				<button type="button" onClick={onDismiss} className="shrink-0">
					<Icon name="close" size={16} className="text-gray-500" />
				</button>
			)}
		</div>
	);
}

export { Alert, alertVariants };
