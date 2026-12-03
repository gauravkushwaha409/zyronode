import {
	Button,
	DialogWrapper,
	EmptyState,
	ErrorState,
	Icon,
	LoadingState,
	Typography,
} from "@package/ui";
import {
	MAX_SAVED_CARDS,
	PAYMENT_METHOD_LAST_CARD_COPY,
	PAYMENT_METHOD_LIMIT_COPY,
} from "../../helpers/payment-method-errors";
import {
	useAddCardDialog,
	useManagePaymentDialog,
} from "../../hooks/dialog/use-subscription-dialog";
import { useMakePaymentMethodMainMutation } from "../../hooks/mutation/use-make-payment-method-main.mutation";
import { useRemovePaymentMethodMutation } from "../../hooks/mutation/use-remove-payment-method.mutation";
import { useReorderBackupPaymentMethodsMutation } from "../../hooks/mutation/use-reorder-backup-payment-methods.mutation";
import { useListPaymentMethods } from "../../hooks/query/use-list-payment-methods.query";
import { BackupPaymentMethodsList } from "../payment-method/backup-payment-methods-list";
import { PaymentMethodRow } from "../payment-method/payment-method-row";

const MAX_BACKUP_PAYMENT_METHODS = MAX_SAVED_CARDS - 1;

export function ManagePaymentDialog() {
	const dialog = useManagePaymentDialog();
	const { data, isPending, isError } = useListPaymentMethods();
	const addCardDialog = useAddCardDialog();
	const removeMutation = useRemovePaymentMethodMutation();
	const makeMainMutation = useMakePaymentMethodMainMutation();
	const reorderMutation = useReorderBackupPaymentMethodsMutation();

	const methods = data?.data?.data ?? [];
	const main = methods.find((method) => method.is_main);
	const backups = methods
		.filter((method) => !method.is_main)
		.sort((a, b) => a.priority - b.priority);

	const canRemove = methods.length > 1;
	const removeDisabledReason = canRemove
		? undefined
		: PAYMENT_METHOD_LAST_CARD_COPY;

	return (
		<DialogWrapper
			dialogHeaderProps={{
				className: "border-b border-b-gray-200",
			}}
			open={dialog.isOpen}
			onOpenChange={dialog.close}
			title="Manage Payment Methods"
			size="sm"
		>
			<div className="flex flex-col gap-6 px-5 py-4">
				{isPending ? (
					<LoadingState message="Loading payment methods..." />
				) : isError ? (
					<ErrorState message="Couldn't load payment methods" />
				) : (
					<>
						<div className="flex flex-col gap-2">
							<Typography.T2 weight="semibold" className="text-gray-800">
								Main Payment Method
							</Typography.T2>
							{main ? (
								<PaymentMethodRow
									method={main}
									badgeLabel="Main"
									badgeVariant="success"
									onRemove={() =>
										removeMutation.mutate({
											payment_method_uuid: main.payment_method_uuid,
										})
									}
									isRemoving={removeMutation.isPending}
									removeDisabled={!canRemove}
									removeDisabledReason={removeDisabledReason}
								/>
							) : (
								<EmptyState
									icon="stripe-logo"
									title="No payment method on file"
									description="Add a card to keep your subscription active."
								/>
							)}
							{!main && (
								<Button className="w-full" onClick={() => addCardDialog.open()}>
									<Icon name="plus" className="h-4 w-4" />
									<Typography.T5 weight="medium">Add Payment Method</Typography.T5>
								</Button>
							)}
						</div>

						<div className="h-px bg-gray-200" />

						<div className="flex flex-col gap-2">
							<div className="flex items-center justify-between">
								<Typography.T2 weight="semibold" className="text-gray-800">
									Backup Payment Methods
								</Typography.T2>
								<Typography.T5 className="text-gray-400">
									{backups.length}/{MAX_BACKUP_PAYMENT_METHODS}
								</Typography.T5>
							</div>

							<BackupPaymentMethodsList
								backups={backups}
								onReorder={(ordered_payment_method_uuids) =>
									reorderMutation.mutate({ ordered_payment_method_uuids })
								}
								isReordering={reorderMutation.isPending}
								onMakeMain={(payment_method_uuid) =>
									makeMainMutation.mutate({ payment_method_uuid })
								}
								isMakingMain={makeMainMutation.isPending}
								onRemove={(payment_method_uuid) =>
									removeMutation.mutate({ payment_method_uuid })
								}
								isRemoving={removeMutation.isPending}
								removeDisabled={!canRemove}
								removeDisabledReason={removeDisabledReason}
							/>

							{main && methods.length >= MAX_SAVED_CARDS && (
								<Typography.T5 className="text-gray-500">
									{PAYMENT_METHOD_LIMIT_COPY}
								</Typography.T5>
							)}

							{main && backups.length < MAX_BACKUP_PAYMENT_METHODS && (
								<Button
									variant="secondary"
									className="w-full"
									onClick={() => addCardDialog.open()}
								>
									<Icon name="plus" className="h-4 w-4" />
									<Typography.T5 weight="medium">Add Backup Card</Typography.T5>
								</Button>
							)}
						</div>

						<div className="flex items-start gap-2 rounded-[6px] border border-warning-200 bg-warning-50 px-3 py-2.5">
							<Typography.T5 className="text-warning-600">
								To replace a card, add the new one first, make it your main card if you
								like, then remove the old one. Your workspace always keeps at least one
								card.
							</Typography.T5>
						</div>
					</>
				)}
			</div>
		</DialogWrapper>
	);
}
