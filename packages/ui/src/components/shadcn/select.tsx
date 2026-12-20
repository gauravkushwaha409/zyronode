import type { IconName } from "@package/icons";
import { Select as SelectPrimitive } from "radix-ui";
import type * as React from "react";
import { cn } from "#lib/utils";
import { Icon } from "../icons";

function Select({
	...props
}: React.ComponentProps<typeof SelectPrimitive.Root>) {
	return <SelectPrimitive.Root data-slot="select" {...props} />;
}

function SelectGroup({
	className,
	...props
}: React.ComponentProps<typeof SelectPrimitive.Group>) {
	return (
		<SelectPrimitive.Group
			data-slot="select-group"
			className={cn("scroll-my-1 space-y-1 p-1", className)}
			{...props}
		/>
	);
}

function SelectValue({
	...props
}: React.ComponentProps<typeof SelectPrimitive.Value>) {
	return <SelectPrimitive.Value data-slot="select-value" {...props} />;
}

function SelectTrigger({
	className,
	size = "default",
	leftIcon,
	children,
	...props
}: React.ComponentProps<typeof SelectPrimitive.Trigger> & {
	size?: "lg" | "default";
	leftIcon?: React.ReactNode | IconName;
}) {
	const iconSize = size === "lg" ? 20 : 16;

	return (
		<SelectPrimitive.Trigger
			data-slot="select-trigger"
			data-size={size}
			className={cn(
				// Base layout
				"group flex w-full cursor-pointer items-center justify-between gap-1.5",
				// Typography per size
				"data-[size=default]:typo-t3 data-[size=lg]:typo-t1 text-sm font-medium whitespace-nowrap",
				// Shape, border & focus ring
				"rounded-[6px] border border-gray-200 outline-none focus-visible:border-primary-500 focus-visible:ring-2 focus-visible:ring-primary-100",
				// Light mode colors
				"bg-transparent text-gray-700",
				// Hover state
				"hover:bg-primary-50 hover:text-gray-950",
				// Disabled & invalid states
				"disabled:pointer-events-none disabled:opacity-50 aria-invalid:ring-3",
				// Placeholder state
				"data-placeholder:font-normal data-placeholder:text-gray-400",
				// Sizing per size variant
				"data-[size=default]:h-10 data-[size=default]:px-3 data-[size=lg]:h-11 data-[size=lg]:px-3.5",
				// Selected value slot styles
				"*:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-1.5",
				// Icon styles
				"[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
				className,
			)}
			{...props}
		>
			{leftIcon ? (
				<div className="flex items-center gap-1.5">
					{typeof leftIcon === "string" ? (
						<Icon
							name={leftIcon as IconName}
							size={iconSize}
							className="shrink-0 text-gray-400"
						/>
					) : (
						leftIcon
					)}
					{children}
				</div>
			) : (
				children
			)}
			<SelectPrimitive.Icon asChild>
				<Icon
					name="arrow-down"
					className="pointer-events-none size-4 text-gray-400 transition-transform duration-300 group-data-[state=open]:rotate-180 group-hover:text-gray-950"
				/>
			</SelectPrimitive.Icon>
		</SelectPrimitive.Trigger>
	);
}

function SelectContent({
	className,
	children,
	position = "popper",
	align = "center",
	...props
}: React.ComponentProps<typeof SelectPrimitive.Content>) {
	return (
		<SelectPrimitive.Portal>
			<SelectPrimitive.Content
				data-slot="select-content"
				data-align-trigger={position === "item-aligned"}
				className={cn(
					// Base layout & scroll
					"relative z-50 max-h-75 origin-(--radix-select-content-transform-origin) overflow-x-hidden overflow-y-auto",
					// Shape & colors
					"rounded-md bg-white-base ring-1 ring-gray-200",
					// Animation (enter/exit)
					"duration-100 data-[align-trigger=true]:animate-none data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
					// Popper position offset
					position === "popper" &&
						"data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1",
					className,
				)}
				position={position}
				align={align}
				{...props}
			>
				<SelectScrollUpButton />
				<SelectPrimitive.Viewport
					data-position={position}
					className={cn(
						"data-[position=popper]:h-(--radix-select-trigger-height) data-[position=popper]:w-full data-[position=popper]:min-w-(--radix-select-trigger-width)",
						position === "popper" && "",
					)}
				>
					{children}
				</SelectPrimitive.Viewport>
				<SelectScrollDownButton />
			</SelectPrimitive.Content>
		</SelectPrimitive.Portal>
	);
}

function SelectLabel({
	className,
	...props
}: React.ComponentProps<typeof SelectPrimitive.Label>) {
	return (
		<SelectPrimitive.Label
			data-slot="select-label"
			className={cn("px-2 py-1.5 text-xs text-muted-foreground", className)}
			{...props}
		/>
	);
}

function SelectItem({
	className,
	children,
	...props
}: React.ComponentProps<typeof SelectPrimitive.Item>) {
	return (
		<SelectPrimitive.Item
			data-slot="select-item"
			className={cn(
				// Base layout
				"group relative flex w-full cursor-pointer items-center gap-2",
				// Shape & spacing
				"rounded-sm py-1.5 pr-8 pl-2 outline-hidden select-none",
				// Light mode colors
				"text-gray-700",
				// Disabled state
				"data-disabled:pointer-events-none data-disabled:opacity-50",
				// Icon styles
				"[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
				// Span (label) styles
				"*:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2",
				// Focus state
				"focus:bg-primary-50",
				// Checked state (dark)
				"data-[state=checked]:bg-primary-100",
				className,
			)}
			{...props}
		>
			<span className="pointer-events-none absolute right-2 flex size-4 items-center justify-center">
				<SelectPrimitive.ItemIndicator>
					<Icon
						name="tick"
						className="pointer-events-none text-primary-500 group-focus:text-primary-500"
					/>
				</SelectPrimitive.ItemIndicator>
			</span>
			<SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
		</SelectPrimitive.Item>
	);
}

function SelectSeparator({
	className,
	...props
}: React.ComponentProps<typeof SelectPrimitive.Separator>) {
	return (
		<SelectPrimitive.Separator
			data-slot="select-separator"
			className={cn("pointer-events-none -mx-1 my-1 h-px bg-border", className)}
			{...props}
		/>
	);
}

function SelectScrollUpButton({
	className,
	...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollUpButton>) {
	return (
		<SelectPrimitive.ScrollUpButton
			data-slot="select-scroll-up-button"
			className={cn(
				"z-10 flex cursor-default items-center justify-center bg-popover py-1 text-gray-700 [&_svg:not([class*='size-'])]:size-4",
				className,
			)}
			{...props}
		>
			<Icon name="arrow-up" />
		</SelectPrimitive.ScrollUpButton>
	);
}

function SelectScrollDownButton({
	className,
	...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollDownButton>) {
	return (
		<SelectPrimitive.ScrollDownButton
			data-slot="select-scroll-down-button"
			className={cn(
				"z-10 flex cursor-default items-center justify-center bg-white-base py-1 text-gray-700 [&_svg:not([class*='size-'])]:size-4",
				className,
			)}
			{...props}
		>
			<Icon name="arrow-down" />
		</SelectPrimitive.ScrollDownButton>
	);
}

export {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectLabel,
	SelectScrollDownButton,
	SelectScrollUpButton,
	SelectSeparator,
	SelectTrigger,
	SelectValue,
};
