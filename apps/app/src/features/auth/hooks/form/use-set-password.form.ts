import { useForm } from "@package/form";
import { type SetPasswordSchema, setPasswordSchema } from "../../schema";

export function useSetPasswordForm() {
	const form = useForm<SetPasswordSchema>({
		schema: setPasswordSchema,
		defaultValues: { password: "", confirmPassword: "" },
	});
	return { form };
}
