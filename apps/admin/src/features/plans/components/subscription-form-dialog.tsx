import { DialogWrapper } from "@package/ui";
import {
	useSubscriptionCreateDialog,
	useSubscriptionEditDialog,
} from "../hooks/use-subscription-dialog";
import type { Subscription } from "../types/subscription.types";
import {
	CreateSubscriptionMutation,
	EditSubscriptionMutation,
} from "./subscription-mutation";

export function CreateSubscriptionDialog() {
	const { close } = useSubscriptionCreateDialog();
	return (
		<DialogWrapper
			open
			onOpenChange={(open) => !open && close()}
			title="Create subscription"
			description="Configure pricing and usage limits for this SaaS subscription."
		>
			<CreateSubscriptionMutation />
		</DialogWrapper>
	);
}

export function EditSubscriptionDialog({
	subscription,
}: {
	subscription: Subscription;
}) {
	const { close } = useSubscriptionEditDialog();
	return (
		<DialogWrapper
			open
			onOpenChange={(open) => !open && close()}
			title="Edit subscription"
			description="Configure pricing and usage limits for this SaaS subscription."
		>
			<EditSubscriptionMutation subscription={subscription} />
		</DialogWrapper>
	);
}
