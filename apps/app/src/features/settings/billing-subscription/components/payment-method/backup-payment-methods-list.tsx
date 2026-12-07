import { SortableList, Typography } from "@package/ui";
import { useMemo } from "react";
import type { ListedPaymentMethod } from "../../types/payment-method.types";
import { PaymentMethodRow } from "./payment-method-row";

interface BackupItem extends ListedPaymentMethod {
	id: string;
}

interface BackupPaymentMethodsListProps {
	backups: ListedPaymentMethod[];
	onReorder: (orderedPaymentMethodUuids: string[]) => void;
	isReordering?: boolean;
	onMakeMain: (paymentMethodUuid: string) => void;
	isMakingMain?: boolean;
	onRemove: (paymentMethodUuid: string) => void;
	isRemoving?: boolean;
	removeDisabled?: boolean;
	removeDisabledReason?: string | undefined;
}

export function BackupPaymentMethodsList({
	backups,
	onReorder,
	isReordering = false,
	onMakeMain,
	isMakingMain = false,
	onRemove,
	isRemoving = false,
	removeDisabled = false,
	removeDisabledReason,
}: BackupPaymentMethodsListProps) {
	const items = useMemo<BackupItem[]>(
		() =>
			backups.map((backup) => ({ ...backup, id: backup.payment_method_uuid })),
		[backups],
	);

	if (items.length === 0) {
		return (
			<Typography.T5 className="text-gray-500 italic">
				No backup cards added yet. Backups are tried in order if your main card
				fails.
			</Typography.T5>
		);
	}

	function handleReorder(fromIndex: number, toIndex: number) {
		const next = [...items];
		const [moved] = next.splice(fromIndex, 1);
		if (!moved) return;
		next.splice(toIndex, 0, moved);
		onReorder(next.map((item) => item.payment_method_uuid));
	}

	return (
		<SortableList
			items={items}
			onReorder={handleReorder}
			className="flex flex-col gap-2"
			renderItem={({ item, index, dragHandleProps }) => (
				<PaymentMethodRow
					method={item}
					badgeLabel={`Backup #${index + 1}`}
					badgeVariant="info"
					onMakeMain={() => onMakeMain(item.payment_method_uuid)}
					isMakingMain={isMakingMain || isReordering}
					onRemove={() => onRemove(item.payment_method_uuid)}
					isRemoving={isRemoving || isReordering}
					removeDisabled={removeDisabled}
					removeDisabledReason={removeDisabledReason}
					dragHandleProps={dragHandleProps}
				/>
			)}
		/>
	);
}
