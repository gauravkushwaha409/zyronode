import { cn } from "#lib/utils";
import { Button } from "../base-ui";
import type { TabButtonProps } from "./tabbed-dashboard";

type TabbedButtonProps<T extends string> = TabButtonProps<T>;

function UnderlineButton<T extends string>({
	label,
	isSelected,
	onClick,
}: TabbedButtonProps<T>) {
	return (
		<button
			onClick={onClick}
			className={`typo-t2 text-gray-800 px-3.5 py-3 border-b-[1.5px] ${isSelected ? "border-b-primary-500 dark:text-primary-500" : "border-b-transparent"}`}
			type="button"
		>
			{label}
		</button>
	);
}

function UnderlineTextButton<T extends string>({
	label,
	isSelected,
	onClick,
}: TabbedButtonProps<T>) {
	return (
		<button
			onClick={onClick}
			className={`relative typo-t2 text-gray-500 px-3.5 py-3 font-medium cursor-pointer ${isSelected && "text-primary-500"}`}
			type="button"
		>
			{label}
			{isSelected && (
				<span
					className="
            absolute
            left-0
            -bottom-px
            h-[1.5px]
            w-full
            bg-primary-500
          "
				/>
			)}
		</button>
	);
}

function SoftBackgroundButton<T extends string>({
	label,
	isSelected,
	onClick,
	className,
}: TabbedButtonProps<T>) {
	return (
		<button
			onClick={onClick}
			className={cn(
				"typo-t2 cursor-pointer font-semibold text-gray-500 px-3.5 py-2 rounded-[6px]",
				isSelected ? "bg-primary-50 text-gray-800" : "hover:bg-primary-25",
				className,
			)}
			type="button"
		>
			{label}
		</button>
	);
}

function SwitchButton<T extends string>({
	label,
	isSelected,
	onClick,
}: TabbedButtonProps<T>) {
	return (
		<button
			type="button"
			onClick={onClick}
			aria-label={label}
			className={cn(
				"flex cursor-pointer items-center justify-center transition-colors rounded-[6px] p-2 font-medium typo-t5 ",
				isSelected
					? "bg-gray-50  text-gray-950 shadow-sm"
					: " text-gray-500 hover:bg-gray-25",
			)}
		>
			{label}
		</button>
	);
}

function SwitchButtonWithIcon<T extends string>({
	icon = "accounts",
	label,
	isSelected,
	onClick,
}: TabbedButtonProps<T>) {
	return (
		<Button
			onClick={onClick}
			variant="ghost"
			aria-label={label}
			className={cn(
				"flex w-fit cursor-pointer items-center border border-transparent justify-center transition-colors rounded-[6px] px-2.5 py-2 font-medium typo-t5",
				isSelected ? " text-primary-500 border-primary-300!" : "text-gray-500",
			)}
			showTooltip
			tooltipPlacement="top-right"
			tooltipText={label}
			icon={icon}
		/>
	);
}

function NotificationSwitch<T extends string>({
	label,
	isSelected,
	onClick,
}: TabbedButtonProps<T>) {
	return (
		<Button
			onClick={onClick}
			aria-label={label}
			className={cn(
				"flex w-full rounded-full shrink typo-t4 cursor-pointer items-center border border-transparent justify-center transition-colors px-3 py-1.25 font-medium",
				isSelected
					? " text-primary-500 bg-primary-50"
					: "text-gray-500 bg-white-base",
			)}
		>
			{label}
		</Button>
	);
}

export const TabbedDashboardButtons = {
	UnderlineButton,
	UnderlineTextButton,
	SoftBackgroundButton,
	SwitchButton,
	SwitchButtonWithIcon,
	NotificationSwitch,
};
