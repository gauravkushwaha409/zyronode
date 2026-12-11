import { useForm } from "@package/form";
import { type ForgotPasswordSchema, forgotPasswordSchema } from "../../schema";

export function useForgotPasswordForm() {
	const form = useForm<ForgotPasswordSchema>({
		defaultValues: { email: "" },
		schema: forgotPasswordSchema,
	});
	return { form };
}
