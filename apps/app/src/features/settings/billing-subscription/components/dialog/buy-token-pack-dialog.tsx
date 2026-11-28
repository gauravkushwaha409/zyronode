import {
	Button,
	DialogWrapper,
	Icon,
	Input,
	Skeleton,
	Typography,
} from "@package/ui";
import { formatAmountWithCode } from "../../helpers/format-money";
import {
	CHECKING_PURCHASE_COPY,
	NO_DISCOUNT_COPY,
	NO_PAYMENT_METHOD_COPY,
	PAYMENT_DELAYED_COPY,
	PAYMENT_HELD_COPY,
	packSummary,
	packsAddedCopy,
	QUOTE_FAILED_COPY,
	TAX_AT_CHECKOUT_COPY,
	TOKEN_PACK_ERROR_CODE,
	tokenPackCodeMessage,
} from "../../helpers/token-pack";
import {
	type BuyPhase,
	useBuyTokenPackFlow,
} from "../../hooks/custom/use-buy-token-pack-flow";
import {
	useBuyTokenPackDialog,
	useManagePaymentDialog,
} from "../../hooks/dialog/use-subscription-dialog";
import type {
	TokenPack,
	TokenPackBlockedReason,
	TokenPackQuote,
} from "../../types/ai-token.types";
import { BuyTokenPackAddressForm } from "../token-packs/buy-token-pack-address-form";

const WAITING_COPY: Partial<Record<BuyPhase, string>> = {
	authenticating: "Complete your bank's check to finish the payment.",
	waiting: "Confirming your payment...",
};

/** "3 × $5.00 + tax $0.45" (tax only when the provider could preview it). */
function quoteBreakdown(quote: TokenPackQuote) {
	const unit = formatAmountWithCode(quote.pack.unit_amount, quote.currency);
	const tax =
		quote.tax_status === "complete" && quote.tax !== null
			? ` + tax ${formatAmountWithCode(quote.tax, quote.currency)}`
			: "";
	return `${quote.quantity} × ${unit}${tax}`;
}

function BlockedView({
	code,
	onAddPaymentMethod,
}: {
	code: string;
	onAddPaymentMethod: () => void;
}) {
	if (code === TOKEN_PACK_ERROR_CODE.PAYMENT_METHOD_REQUIRED) {
		return (
			<div className="flex flex-col items-start gap-4">
				<Typography.T3 role="alert" className="text-gray-800">
					{NO_PAYMENT_METHOD_COPY}
				</Typography.T3>
				<Button onClick={onAddPaymentMethod}>Add payment method</Button>
			</div>
		);
	}
	return (
		<Typography.T3 role="alert" className="text-gray-800">
			{tokenPackCodeMessage(code)}
		</Typography.T3>
	);
}

function QuantityStep({
	pack,
	flow,
	min,
	max,
}: {
	pack: TokenPack;
	flow: ReturnType<typeof useBuyTokenPackFlow>;
	min: number;
	max: number;
}) {
	const current = flow.quantity;
	const step = (delta: number) =>
		flow.setQuantityInput(
			String(Math.min(max, Math.max(min, (current ?? min) + delta))),
		);
	const unit = formatAmountWithCode(pack.unit_amount, pack.currency);
	return (
		<div className="flex flex-col gap-4">
			<Typography.T3 weight="medium" className="text-gray-950">
				{packSummary(pack)} — {unit}
			</Typography.T3>

			<div className="flex flex-col gap-2">
				<label htmlFor="buy-pack-quantity" className="typo-t4 text-gray-700">
					Quantity
				</label>
				<div className="flex items-center gap-2">
					<Button
						variant="secondary"
						size="icon-sm"
						aria-label="Decrease quantity"
						disabled={current === null || current <= min}
						onClick={() => step(-1)}
					>
						<Icon name="minus" size={14} />
					</Button>
					<Input
						id="buy-pack-quantity"
						inputMode="numeric"
						autoComplete="off"
						className="w-20 [&_input]:text-center"
						value={flow.quantityInput}
						aria-invalid={flow.quantityError !== null}
						aria-describedby="buy-pack-quantity-error"
						onChange={(event) => flow.setQuantityInput(event.target.value)}
					/>
					<Button
						variant="secondary"
						size="icon-sm"
						aria-label="Increase quantity"
						disabled={current !== null && current >= max}
						onClick={() => step(1)}
					>
						<Icon name="plus" size={14} />
					</Button>
				</div>
				{flow.quantityError && (
					<Typography.T4
						id="buy-pack-quantity-error"
						role="alert"
						className="text-alert-500"
					>
						{flow.quantityError}
					</Typography.T4>
				)}
			</div>

			{flow.quantity !== null &&
				(flow.quote ? (
					<div className="flex flex-col gap-1" aria-live="polite">
						<Typography.T4 className="text-gray-500">
							{quoteBreakdown(flow.quote)}
						</Typography.T4>
						<Typography.T3 weight="semibold" className="text-gray-950">
							Total {formatAmountWithCode(flow.quote.total, flow.quote.currency)}
						</Typography.T3>
						{flow.quote.tax_status === "unavailable" && (
							<Typography.T4 className="text-gray-500">
								{TAX_AT_CHECKOUT_COPY}
							</Typography.T4>
						)}
					</div>
				) : flow.quoteFailed ? (
					<div className="flex flex-col items-start gap-3">
						<Typography.T4 role="alert" className="text-alert-500">
							{QUOTE_FAILED_COPY}
						</Typography.T4>
						<Button variant="secondary" onClick={() => flow.retryQuote()}>
							Retry
						</Button>
					</div>
				) : (
					<div className="flex flex-col gap-2" aria-busy="true">
						<Skeleton className="h-4 w-1/2" />
						<Skeleton className="h-5 w-1/3" />
					</div>
				))}

			<Typography.T4 className="text-gray-500">{NO_DISCOUNT_COPY}</Typography.T4>
		</div>
	);
}

function ConfirmStep({ quote }: { quote: TokenPackQuote }) {
	return (
		<div className="flex flex-col gap-2">
			<Typography.T3 weight="medium" className="text-gray-950">
				{quote.quantity} × {packSummary(quote.pack)},{" "}
				{formatAmountWithCode(quote.total, quote.currency)} charged to card ending{" "}
				{quote.card.last4}
			</Typography.T3>
			{quote.tax_status === "unavailable" && (
				<Typography.T4 className="text-gray-500">
					{TAX_AT_CHECKOUT_COPY}
				</Typography.T4>
			)}
		</div>
	);
}

function BuyTokenPackBody({
	pack,
	blockedReason,
	minQuantity,
	maxQuantity,
	onClose,
}: {
	pack: TokenPack;
	blockedReason: TokenPackBlockedReason | null;
	minQuantity: number;
	maxQuantity: number;
	onClose: () => void;
}) {
	const paymentDialog = useManagePaymentDialog();
	const flow = useBuyTokenPackFlow({
		pack,
		range: { min: minQuantity, max: maxQuantity },
		initialBlockedCode: blockedReason,
	});

	const finished =
		flow.phase === "added" || flow.phase === "delayed" || flow.phase === "held";
	const waitingCopy = WAITING_COPY[flow.phase];
	const needsAddress =
		flow.blockedCode === TOKEN_PACK_ERROR_CODE.BILLING_DETAILS_REQUIRED;
	const confirming = flow.step === "confirm" && flow.quote !== null;

	function handleOpenChange(open: boolean) {
		// Closing mid-payment would orphan the bank's check.
		if (open || flow.isBusy) return;
		if (flow.phase === "waiting") flow.refreshBilling();
		onClose();
	}

	function addPaymentMethod() {
		onClose();
		paymentDialog.open();
	}

	const continueDisabled =
		flow.blockedCode !== null || flow.quantity === null || flow.quote === null;
	const payDisabled =
		flow.blockedCode !== null || flow.quote === null || flow.phase !== "review";

	return (
		<DialogWrapper
			dialogHeaderProps={{ className: "border-b border-b-gray-200" }}
			open
			onOpenChange={handleOpenChange}
			title="Buy more AI actions"
			size="sm"
			footer={
				<div className="grid grid-cols-2 gap-3 px-5 pb-5">
					{finished ? (
						<Button className="col-span-2" onClick={() => handleOpenChange(false)}>
							Done
						</Button>
					) : confirming ? (
						<>
							<Button
								variant="secondary"
								disabled={!flow.canGoBack}
								onClick={() => flow.goBack()}
							>
								Back
							</Button>
							<Button
								disabled={payDisabled}
								isPending={flow.isBusy || flow.phase === "waiting"}
								onClick={() => flow.confirm()}
							>
								{flow.error ? "Retry" : "Pay now"}
							</Button>
						</>
					) : (
						<>
							<Button
								variant="secondary"
								disabled={flow.isBusy}
								onClick={() => handleOpenChange(false)}
							>
								Cancel
							</Button>
							<Button disabled={continueDisabled} onClick={() => flow.goToConfirm()}>
								Continue to payment
							</Button>
						</>
					)}
				</div>
			}
		>
			<div className="flex flex-col gap-4 px-5 py-4">
				{flow.phase === "added" && flow.quantity !== null && (
					<div className="flex items-start gap-3" role="status">
						<Icon name="tick" size={18} className="mt-0.5 text-success-600" />
						<Typography.T3 className="text-gray-800">
							{packsAddedCopy(pack, flow.quantity)}
						</Typography.T3>
					</div>
				)}
				{flow.phase === "delayed" && (
					<Typography.T3 role="status" className="text-gray-800">
						{PAYMENT_DELAYED_COPY}
					</Typography.T3>
				)}
				{flow.phase === "held" && (
					<Typography.T3 role="status" className="text-gray-800">
						{PAYMENT_HELD_COPY}
					</Typography.T3>
				)}
				{waitingCopy && (
					<Typography.T3 role="status" className="text-gray-800">
						{waitingCopy}
					</Typography.T3>
				)}

				{!finished && !waitingCopy && flow.isCheckingPurchase && (
					<div className="flex flex-col gap-3" role="status">
						<Typography.T3 className="text-gray-700">
							{CHECKING_PURCHASE_COPY}
						</Typography.T3>
						<Skeleton className="h-5 w-48" />
						<Skeleton className="h-9 w-40" />
					</div>
				)}

				{!finished && !waitingCopy && !flow.isCheckingPurchase && (
					<>
						{flow.blockedCode ? (
							needsAddress ? (
								<BuyTokenPackAddressForm onSaved={flow.recheckAfterAddress} />
							) : (
								<BlockedView
									code={flow.blockedCode}
									onAddPaymentMethod={addPaymentMethod}
								/>
							)
						) : confirming && flow.quote ? (
							<ConfirmStep quote={flow.quote} />
						) : (
							<QuantityStep
								pack={pack}
								flow={flow}
								min={minQuantity}
								max={maxQuantity}
							/>
						)}
						{flow.error && (
							<Typography.T4 role="alert" className="text-alert-500">
								{flow.error}
							</Typography.T4>
						)}
					</>
				)}
			</div>
		</DialogWrapper>
	);
}

/** Buy dialog. Its body is mounted per open, so each open gets a fresh idempotency key. */
export function BuyTokenPackDialog() {
	const { isOpen, close, dialogData } = useBuyTokenPackDialog();
	if (!isOpen || !dialogData) return null;
	return (
		<BuyTokenPackBody
			pack={dialogData.pack}
			blockedReason={dialogData.blockedReason}
			minQuantity={dialogData.minQuantity}
			maxQuantity={dialogData.maxQuantity}
			onClose={close}
		/>
	);
}
