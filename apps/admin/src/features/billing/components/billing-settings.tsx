import {
	FormSelect,
	FormWrapper,
	useForm,
	useFormContext,
} from "@package/form";
import { Button, SectionHeader, Typography, toast } from "@package/ui";
import { useEffect } from "react";
import { z } from "zod";
import { useSubscriptionsQuery } from "@/features/plans/hooks/use-subscriptions";
import { useUpdateBillingSettingsMutation } from "../hooks";

const settingsSchema = z.object({
	defaultPlanId: z.string().min(1, "Default plan is required"),
	trialPlanId: z.string().min(1, "Trial plan is required"),
});

type SettingsForm = z.infer<typeof settingsSchema>;

function DefaultPlanSelect() {
	const { data: plansData } = useSubscriptionsQuery();
	const plans = plansData?.data?.data?.items ?? [];
	const { watch } = useFormContext<SettingsForm>();

	const defaultPlanId = watch("defaultPlanId");
	const trialPlanId = watch("trialPlanId");

	return (
		<div className="space-y-2">
			<FormSelect
				name="defaultPlanId"
				label="Default Plan"
				hint="This plan will be assigned to new organizations by default"
				placeholder="Select default plan"
				options={plans.map((plan) => ({
					value: plan.id,
					label: `${plan.name} ($${(plan.monthlyPrice / 100).toFixed(2)}/mo)`,
				}))}
			/>
			{defaultPlanId && defaultPlanId === trialPlanId && (
				<Typography.T4 className="text-destructive">
					Default and trial plans cannot be the same
				</Typography.T4>
			)}
		</div>
	);
}

function TrialPlanSelect() {
	const { data: plansData } = useSubscriptionsQuery();
	const plans = plansData?.data?.data?.items ?? [];
	const { watch } = useFormContext<SettingsForm>();

	const defaultPlanId = watch("defaultPlanId");
	const trialPlanId = watch("trialPlanId");

	return (
		<div className="space-y-2">
			<FormSelect
				name="trialPlanId"
				label="Trial Plan"
				hint="This plan will be available for free trials"
				placeholder="Select trial plan"
				options={plans.map((plan) => ({
					value: plan.id,
					label: `${plan.name} ($${(plan.monthlyPrice / 100).toFixed(2)}/mo)`,
				}))}
			/>
			{trialPlanId && trialPlanId === defaultPlanId && (
				<Typography.T4 className="text-destructive">
					Trial and default plans cannot be the same
				</Typography.T4>
			)}
		</div>
	);
}

function SettingsFormContent() {
	const { data: plansData } = useSubscriptionsQuery();
	const plans = plansData?.data?.data?.items ?? [];
	const updateBillingSettings = useUpdateBillingSettingsMutation();

	const form = useForm<SettingsForm>({
		schema: settingsSchema,
		defaultValues: { defaultPlanId: "", trialPlanId: "" },
	});

	// Pre-populate (and keep in sync) with the plans currently flagged as
	// default / trial. Only resets when those flags actually change, so
	// unsaved edits survive background refetches.
	const currentDefaultPlanId = plans.find((plan) => plan.isDefault)?.id ?? "";
	const currentTrialPlanId = plans.find((plan) => plan.isTrial)?.id ?? "";

	useEffect(() => {
		form.reset({
			defaultPlanId: currentDefaultPlanId,
			trialPlanId: currentTrialPlanId,
		});
	}, [form, currentDefaultPlanId, currentTrialPlanId]);

	const onSubmit = (data: SettingsForm) => {
		if (data.defaultPlanId === data.trialPlanId) {
			toast.error("Default and trial plans cannot be the same");
			return;
		}

		updateBillingSettings.mutate(
			{
				defaultPlanId: data.defaultPlanId,
				trialPlanId: data.trialPlanId,
			},
			{
				onSuccess: () => toast.success("Billing settings updated successfully"),
				onError: () => toast.error("Failed to update billing settings"),
			},
		);
	};

	return (
		<FormWrapper<SettingsForm>
			useFormMethods={form}
			formProps={{ onSubmit: form.handleSubmit(onSubmit), className: "space-y-6" }}
		>
			<DefaultPlanSelect />
			<TrialPlanSelect />
			<div className="flex justify-end">
				<Button type="submit">Save Settings</Button>
			</div>
		</FormWrapper>
	);
}

export function BillingSettings() {
	return (
		<div className="p-6 max-w-2xl">
			<SectionHeader
				heading="Billing Settings"
				description="Configure default and trial plans for the platform."
			/>
			<div className="mt-6 space-y-4">
				<SettingsFormContent />
			</div>
		</div>
	);
}
