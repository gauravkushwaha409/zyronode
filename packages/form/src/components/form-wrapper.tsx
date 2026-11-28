import { type ComponentPropsWithoutRef, type ReactNode } from "react";
import {
	type FieldValues,
	FormProvider,
	type UseFormReturn,
} from "react-hook-form";

interface FormWrapperProps<T extends FieldValues> {
	children: ReactNode;
	useFormMethods: UseFormReturn<T>;
	formProps?: ComponentPropsWithoutRef<"form">;
}

export const FormWrapper = <T extends FieldValues>({
	children,
	useFormMethods,
	formProps,
}: FormWrapperProps<T>) => {
	const { className, onSubmit, ...restFormProps } = formProps ?? {};

	return (
		<FormProvider {...useFormMethods}>
			<form className={className} onSubmit={onSubmit} {...restFormProps}>
				{children}
			</form>
		</FormProvider>
	);
};
