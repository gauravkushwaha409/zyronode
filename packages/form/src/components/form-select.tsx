import type { IconName } from "@package/icons";
import {
	Icon,
	Label,
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectTrigger,
	SelectValue,
	Typography,
} from "@package/ui";
import { cn } from "@package/ui/lib/utils";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { Controller, get, useFormContext } from "react-hook-form";

interface Option {
	label: string | ReactNode;
	value: string;
	disabled?: boolean;
}

interface FormSelectProps {
	name: string;
	label?: string;
	hint?: string;
	placeholder?: string;
	options: Option[];
	/** Shown in the open list when there are no options (CI-122). */
	emptyMessage?: string;
	className?: string;
	disabled?: boolean;
	required?: boolean;
	leftIcon?: React.ReactNode | IconName;
	size?: "default" | "lg";
	labelProps?: React.ComponentProps<typeof Label>;
	selectItemProps?: Omit<ComponentPropsWithoutRef<typeof SelectItem>, "value">;
}

export function FormSelect({
	name,
	label,
	hint,
	placeholder = "Select an option",
	options,
	emptyMessage = "No options available",
	className,
	disabled,
	required,
	leftIcon,
	size = "default",
	labelProps,
	selectItemProps,
}: FormSelectProps) {
	const {
		control,
		formState: { errors },
	} = useFormContext();

	const error = get(errors, name);

	// Figma: 40px fields use a 12px label and hint, 44px (lg) fields use 14px.
	const labelTypo = size === "lg" ? "typo-t3" : "typo-t5";
	const hintIconSize = size === "lg" ? 16 : 14;
	const HintText = size === "lg" ? Typography.T3 : Typography.T5;

	return (
		<Controller
			name={name}
			control={control}
			defaultValue=""
			render={({ field }) => {
				return (
					<div className={cn("flex flex-col gap-1.5", className)}>
						{/* Label */}
						<div className="flex flex-row gap-1.5">
							{label && (
								<Label
									htmlFor={name}
									className={cn(labelTypo, "text-gray-600")}
									{...labelProps}
								>
									{label}
								</Label>
							)}
							{required && <p>*</p>}
						</div>

						{/* Select */}
						<Select
							value={options.some((o) => o.value === field.value) ? field.value : ""}
							onValueChange={(value) => {
								// Radix's hidden native select echoes "" when the value is
								// set from outside (e.g. an edit form filled after load)
								// before its options are registered. No item can have an
								// empty value, so "" is never a pick: ignore it rather than
								// wipe the loaded value (CI-676).
								if (value !== "") field.onChange(value);
							}}
							disabled={!!disabled}
						>
							<SelectTrigger id={name} leftIcon={leftIcon} size={size}>
								<SelectValue placeholder={placeholder} />
							</SelectTrigger>

							<SelectContent>
								<SelectGroup>
									{options.length === 0 && (
										<Typography.T4 className="px-3 py-2 text-gray-500">
											{emptyMessage}
										</Typography.T4>
									)}
									{options.map((opt) => (
										<SelectItem
											key={opt.value}
											value={opt.value}
											disabled={!!opt.disabled}
											{...selectItemProps}
										>
											{opt.label}
										</SelectItem>
									))}
								</SelectGroup>
							</SelectContent>
						</Select>

						{/* Hint */}
						{hint && !error && (
							<div className="flex items-center gap-1.5">
								<Icon name="alert" size={hintIconSize} className="text-gray-400" />
								<HintText className="text-gray-500">{hint}</HintText>
							</div>
						)}

						{/* Error */}
						{error && (
							<div className="flex items-center gap-1.5">
								<Icon name="alert" size={hintIconSize} className="text-alert-500" />
								<HintText className="text-alert-500">
									{error.message as string}
								</HintText>
							</div>
						)}
					</div>
				);
			}}
		/>
	);
}
