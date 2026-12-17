import {
	FormInput,
	FormTextarea,
	FormWrapper,
	useFormContext,
	useWatch,
} from "@package/form";
import { Button } from "@package/ui";
import type { OrganizationOnboardingSchema } from "@/features/onboarding/schemas";
import {
	useOrganizationOnboardingForm,
	useOrganizationOnboardingMutation,
} from "../../hooks";

function Step1OrgInfo() {
	const { formState, control } = useFormContext<OrganizationOnboardingSchema>();
	const name = useWatch({ control, name: "name" });
	const domain = useWatch({ control, name: "domain" });

	const isDisabled =
		!name ||
		!domain ||
		!!formState.errors.name ||
		!!formState.errors.domain ||
		!!formState.errors.description;

	return (
		<div className="space-y-6">
			<FormInput
				name="name"
				label="Name of your company"
				placeholder="Your Company"
				required
			/>
			<FormInput
				name="domain"
				label="Your website domain (url)"
				placeholder="company.com"
				required
			/>
			<FormTextarea
				size="lg"
				name="description"
				label="Description"
				placeholder="Tell us about your company"
				hint="Maximum of number of characters is 500"
			/>
			<Button type="submit" disabled={isDisabled}>
				Create Organization
			</Button>
		</div>
	);
}

export const OrganizationOnboarding = () => {
	const organizationOnboardingForm = useOrganizationOnboardingForm();
	const organizationMutation = useOrganizationOnboardingMutation();

	const handleSubmit = organizationOnboardingForm.form.handleSubmit(
		async (values) => {
			organizationMutation.mutate({
				name: values.name,
				domain: values.domain,
				...(values.description && { description: values.description }),
			});
		},
		(error) => {
			console.error("Form Errors:", error);
		},
	);

	return (
		<FormWrapper
			useFormMethods={organizationOnboardingForm.form}
			formProps={{ onSubmit: handleSubmit, className: "w-full" }}
		>
			<Step1OrgInfo />
		</FormWrapper>
	);
};
