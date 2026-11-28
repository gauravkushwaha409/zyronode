import type React from "react";
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "../shadcn/select";

interface SelectTriggerProps
	extends React.ComponentProps<typeof SelectTrigger> {}

interface SelectWrapperProps {
	value?: string;
	onValueChange?: (value: string) => void;
	options?: readonly { value: string; label: React.ReactNode }[];
	children?: React.ReactNode;
	placeholder?: string;
	Trigger?: React.ComponentType<SelectTriggerProps>;

	selectProps?: Omit<
		React.ComponentProps<typeof Select>,
		"value" | "onValueChange"
	>;
	selectTriggerProps?: React.ComponentProps<typeof SelectTrigger>;
	selectContentProps?: React.ComponentProps<typeof SelectContent>;
}

export function SelectWrapper({
	value,
	onValueChange,
	options,
	children,
	placeholder,
	Trigger,
	selectProps,
	selectTriggerProps,
	selectContentProps,
}: SelectWrapperProps) {
	return (
		<Select
			{...selectProps}
			{...(value !== undefined ? { value } : {})}
			{...(onValueChange ? { onValueChange } : {})}
		>
			{Trigger ? (
				<Trigger {...selectTriggerProps} />
			) : (
				<SelectTrigger {...selectTriggerProps}>
					<SelectValue placeholder={placeholder} />
				</SelectTrigger>
			)}
			<SelectContent {...selectContentProps}>
				<SelectGroup>
					{options?.map((option) => (
						<SelectItem key={option.value} value={option.value}>
							{option.label}
						</SelectItem>
					))}
					{children}
				</SelectGroup>
			</SelectContent>
		</Select>
	);
}
