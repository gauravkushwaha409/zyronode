import { FormWrapper } from "@package/form";
import { toast } from "@package/ui";
import { useEffect } from "react";
import {
	toFormValues,
	toSubscriptionPayload,
	useSubscriptionForm,
} from "../hooks/form/use-subscription-form";
import { useSubscriptionMutation } from "../hooks/mutation/use-subscription.mutation";
import type { Subscription } from "../types";
import { SubscriptionForm } from "./subscription-form";

export function CreateSubscriptionMutation({
	onClose,
}: {
	onClose: () => void;
}) {
	const subscriptionForm = useSubscriptionForm();
	const subscriptionMutation = useSubscriptionMutation();

	const handleSubmit = subscriptionForm.form.handleSubmit((data) => {
		subscriptionMutation.mutate(toSubscriptionPayload(data), {
			onSuccess: () => {
				toast.success("Subscription created successfully");
				onClose();
			},
			onError: () => toast.error("Unable to create subscription"),
		});
	});

	return (
		<FormWrapper
			useFormMethods={subscriptionForm.form}
			formProps={{ onSubmit: handleSubmit }}
		>
			<SubscriptionForm isPending={subscriptionMutation.isPending} />
		</FormWrapper>
	);
}

export function EditSubscriptionMutation({
	subscription,
	onClose,
}: {
	subscription: Subscription;
	onClose: () => void;
}) {
	const subscriptionForm = useSubscriptionForm();
	const subscriptionMutation = useSubscriptionMutation(subscription.id);

	useEffect(() => {
		subscriptionForm.form.reset(toFormValues(subscription));
	}, [subscription, subscriptionForm.form]);

	const handleSubmit = subscriptionForm.form.handleSubmit((data) => {
		subscriptionMutation.mutate(toSubscriptionPayload(data), {
			onSuccess: () => {
				toast.success("Subscription updated successfully");
				onClose();
			},
			onError: () => toast.error("Unable to update subscription"),
		});
	});

	return (
		<FormWrapper
			useFormMethods={subscriptionForm.form}
			formProps={{ onSubmit: handleSubmit }}
		>
			<SubscriptionForm
				subscription={subscription}
				isPending={subscriptionMutation.isPending}
			/>
		</FormWrapper>
	);
}
