import { DialogWrapper } from "@package/ui";
import type { Subscription } from "../types";
import {
	CreateSubscriptionMutation,
	EditSubscriptionMutation,
} from "./subscription-mutation";

export function CreateSubscriptionDialog({ onClose }: { onClose: () => void }) {
	return (
		<DialogWrapper
			open
			onOpenChange={(open) => !open && onClose()}
			title="Create subscription"
			description="Configure pricing and usage limits for this SaaS subscription."
		>
			<CreateSubscriptionMutation onClose={onClose} />
		</DialogWrapper>
	);
}

export function EditSubscriptionDialog({
	subscription,
	onClose,
}: {
	subscription: Subscription;
	onClose: () => void;
}) {
	return (
		<DialogWrapper
			open
			onOpenChange={(open) => !open && onClose()}
			title="Edit subscription"
			description="Configure pricing and usage limits for this SaaS subscription."
		>
			<EditSubscriptionMutation subscription={subscription} onClose={onClose} />
		</DialogWrapper>
	);
}
