import { Button, Table, Typography } from "@package/ui";
import {
	useSubscriptionCreateDialog,
	useSubscriptionEditDialog,
} from "../hooks/use-subscription-dialog";
import { useSubscriptionsQuery } from "../hooks/use-subscriptions";
import { getSubscriptionColumns } from "./subscription-columns";
import {
	CreateSubscriptionDialog,
	EditSubscriptionDialog,
} from "./subscription-form-dialog";

export function SubscriptionsList() {
	const subscriptionsQuery = useSubscriptionsQuery();
	const subscriptions = subscriptionsQuery.data?.data.data.items ?? [];

	const { isOpen: isCreateOpen, open: openCreate } =
		useSubscriptionCreateDialog();
	const { isOpen: isEditOpen, id, open: openEdit } = useSubscriptionEditDialog();

	const editing = id ? subscriptions.find((s) => s.id === id) : null;

	const columns = getSubscriptionColumns({
		openEdit,
	});

	return (
		<div className="space-y-4 p-6">
			<div className="flex items-center justify-between">
				<div>
					<Typography.T1 weight="semibold">
						Billing & Subscription Plans
					</Typography.T1>
					<Typography.T3 className="text-gray-500">
						Create and manage the subscriptions offered by the SaaS platform.
					</Typography.T3>
				</div>
				<Button onClick={openCreate}>Create subscription</Button>
			</div>
			<Table
				data={subscriptions}
				columns={columns}
				getRowId={(subscription) => subscription.id}
				isPending={subscriptionsQuery.isLoading}
				isError={subscriptionsQuery.isError}
				emptyState={
					<Typography.T4 className="text-gray-500">
						No subscriptions configured.
					</Typography.T4>
				}
			/>
			{isCreateOpen && <CreateSubscriptionDialog />}
			{isEditOpen && editing && <EditSubscriptionDialog subscription={editing} />}
		</div>
	);
}
