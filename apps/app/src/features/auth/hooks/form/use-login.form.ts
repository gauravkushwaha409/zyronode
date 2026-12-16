import { useForm } from "@package/form";
import { type LoginSchema, loginSchema } from "../../schema";

export function useLoginForm() {
	const form = useForm<LoginSchema>({
		defaultValues: {
			email: "",
			password: "",
			checkbox: true,
		},
		schema: loginSchema,
	});

	return { form };
}
