import type { IconName } from "@package/icons";
import { cn, Icon, Input, Label, Typography } from "@package/ui";
import {
	type FieldValues,
	get,
	type RegisterOptions,
	useFormContext,
} from "react-hook-form";

interface FormInputProps {
	name: string;
	label?: string;
	hint?: string;
	placeholder?: string;
	leftIcon?: IconName;
	rightIcon?: IconName;
	hintIcon?: IconName;
	size?: "default" | "lg";
	required?: boolean;
	registerOption?: RegisterOptions<FieldValues, string> | undefined;
	inputProps?: React.ComponentProps<typeof Input>;
	wrapperProps?: React.ComponentProps<"div">;
	labelProps?: React.ComponentProps<typeof Label>;
	disabled?: boolean;
	hintIconClassName?: string;
	inputClassName?: string;
}

export function FormInput({
	name,
	label,
	hint,
	leftIcon,
	rightIcon,
	hintIcon = "alert",
	size = "default",
	required,
	placeholder,
	registerOption,
	inputProps,
	disabled = false,
	wrapperProps,
	labelProps,
	hintIconClassName,
	inputClassName,
}: FormInputProps) {
	const {
		register,
		formState: { errors },
	} = useFormContext();
	const error = get(errors, name);
	const { className: wrapperClassName, ...restWrapperProps } =
		wrapperProps ?? {};

	// Figma: 40px fields use a 12px label and hint, 44px (lg) fields use 14px.
	const labelTypo = size === "lg" ? "typo-t3" : "typo-t5";
	const hintIconSize = size === "lg" ? 16 : 14;
	const HintText = size === "lg" ? Typography.T3 : Typography.T5;

	return (
		<div
			className={`flex flex-col gap-1.5 ${wrapperClassName || ""}`}
			{...restWrapperProps}
		>
			{label && (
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
			)}

			<Input
				className={inputClassName}
				aria-invalid={error && true}
				size={size}
				placeholder={placeholder}
				id={name}
				leftIcon={leftIcon}
				rightIcon={rightIcon}
				disabled={disabled}
				{...register(name, registerOption)}
				{...inputProps}
			/>

			{hint && !error && (
				<div className="flex gap-1.5">
					<Icon
						name={hintIcon}
						size={hintIconSize}
						className={cn("text-gray-400", hintIconClassName)}
					/>
					<HintText className="text-gray-500">{hint}</HintText>
				</div>
			)}
			{error && (
				<div className="flex gap-1.5">
					<Icon
						name="alert"
						size={hintIconSize}
						className={cn("text-gray-400", error && "text-alert-500")}
					/>
					<HintText className="text-alert-500">{error.message as string}</HintText>
				</div>
			)}
		</div>
	);
}
