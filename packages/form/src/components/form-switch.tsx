import { Label, Switch, Typography } from "@package/ui";
import type * as React from "react";
import {
	Controller,
	type FieldValues,
	get,
	type RegisterOptions,
	useFormContext,
} from "react-hook-form";

interface FormSwitchProps {
	name: string;
	label?: string;
	size?: "sm" | "default";
	disabled?: boolean;
	registerOption?: RegisterOptions<FieldValues, string>;
	switchProps?: Omit<React.ComponentProps<typeof Switch>, "size">;
	wrapperProps?: React.ComponentProps<"div">;
	labelProps?: React.ComponentProps<typeof Label>;
}

export function FormSwitch({
	name,
	label,
	size = "default",
	disabled,
	registerOption,
	switchProps,
	wrapperProps,
	labelProps,
}: FormSwitchProps) {
	const {
		control,
		formState: { errors },
	} = useFormContext();
	const error = get(errors, name);
	const { className: wrapperClassName, ...restWrapperProps } =
		wrapperProps ?? {};

	return (
		<div
			className={`flex flex-col gap-1 ${wrapperClassName || ""}`}
			{...restWrapperProps}
		>
			<div className="flex items-center gap-4">
				<Controller
					name={name}
					control={control}
					rules={registerOption as RegisterOptions<FieldValues, string>}
					render={({ field }) => (
						<Switch
							id={name}
							size={size}
							checked={!!field.value}
							disabled={disabled ?? field.disabled}
							onCheckedChange={(checked) => field.onChange(checked)}
							{...switchProps}
						/>
					)}
				/>
				{label && (
					<Label
						htmlFor={name}
						{...labelProps}
						className="typo-t1 text-gray-800"
					>
						{label}
					</Label>
				)}
			</div>

			{error && (
				<Typography.T5 className="mt-1.5 text-alert-500">
					{error.message as string}
				</Typography.T5>
			)}
		</div>
	);
}