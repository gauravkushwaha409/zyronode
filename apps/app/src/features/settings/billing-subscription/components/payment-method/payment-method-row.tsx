import {
	Badge,
	Button,
	Icon,
	type SortableDragHandleProps,
	TooltipWrapper,
	Typography,
} from "@package/ui";
import type { PaymentMethodCard } from "../../types/payment-method.types";

export function formatCardBrand(brand: string) {
	return brand.length <= 4
		? brand.toUpperCase()
		: `${brand[0]?.toUpperCase()}${brand.slice(1)}`;
}

interface PaymentMethodRowProps {
	method: PaymentMethodCard;
	badgeLabel: string;
	badgeVariant: "success" | "info";
	onMakeMain?: () => void;
	isMakingMain?: boolean;
	onRemove: () => void;
	isRemoving?: boolean;
	removeDisabled?: boolean;
	removeDisabledReason?: string | undefined;
	dragHandleProps?: SortableDragHandleProps;
}

export function PaymentMethodRow({
	method,
	badgeLabel,
	badgeVariant,
	onMakeMain,
	isMakingMain = false,
	onRemove,
	isRemoving = false,
	removeDisabled = false,
	removeDisabledReason,
	dragHandleProps,
}: PaymentMethodRowProps) {
	const removeButton = (
		<Button
			variant="ghost"
			size="sm"
			className="w-fit text-gray-500 hover:text-alert-500"
			onClick={onRemove}
			disabled={removeDisabled || isRemoving}
		>
			<Icon name="delete" className="h-4 w-4" />
		</Button>
	);

	return (
		<div className="flex items-center gap-3 rounded-[8px] border border-gray-200 bg-white-base px-4 py-3">
			{dragHandleProps && (
				<button
					type="button"
					className="cursor-grab text-gray-400 touch-none"
					{...dragHandleProps.attributes}
					{...dragHandleProps.listeners}
				>
					<Icon name="drag" className="h-4 w-4" />
				</button>
			)}

			<div className="flex flex-1 flex-col gap-0.5">
				<div className="flex items-center gap-2">
					<Typography.T3 weight="medium" className="text-gray-900">
						{formatCardBrand(method.card_brand)} •••• {method.card_last4}
					</Typography.T3>
					<Badge variant={badgeVariant} size="xs">
						{badgeLabel}
					</Badge>
				</div>
				<Typography.T5 className="text-gray-500">
					Expires {String(method.card_exp_month).padStart(2, "0")}/
					{method.card_exp_year}
				</Typography.T5>
			</div>

			<div className="flex items-center gap-1">
				{onMakeMain && (
					<TooltipWrapper tooltipText="Your current main card becomes your first backup.">
						<Button
							variant="ghost"
							size="sm"
							className="w-fit text-gray-600"
							onClick={onMakeMain}
							disabled={isMakingMain}
						>
							<Icon name="refresh" className="h-4 w-4" />
							<Typography.T5 weight="medium">Make main</Typography.T5>
						</Button>
					</TooltipWrapper>
				)}
				{removeDisabled && removeDisabledReason ? (
					<TooltipWrapper tooltipText={removeDisabledReason}>
						{removeButton}
					</TooltipWrapper>
				) : (
					removeButton
				)}
			</div>
		</div>
	);
}
