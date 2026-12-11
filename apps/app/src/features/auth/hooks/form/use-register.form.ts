import { useForm } from "@package/form";
import { type RegisterSchema, registerSchema } from "../../schema";

export function useRegisterForm() {
	const form = useForm<RegisterSchema>({
		defaultValues: {
			firstName: "",
			lastName: "",
			email: "",
			password: "",
			confirmPassword: "",
		},
		schema: registerSchema,
	});

	return { form };
}
