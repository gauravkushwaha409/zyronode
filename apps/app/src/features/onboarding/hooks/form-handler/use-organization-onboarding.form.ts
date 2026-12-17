import { useForm } from "@package/form";
import {
	type OrganizationOnboardingSchema,
	organizationOnboardingSchema,
} from "../../schemas";

export function useOrganizationOnboardingForm() {
	const form = useForm<OrganizationOnboardingSchema>({
		schema: organizationOnboardingSchema,
		defaultValues: {
			description: "",
			name: "",
			domain: "",
		},
	});

	return {
		form,
	};
}
