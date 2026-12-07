import { Skeleton, Typography } from "@package/ui";
import { formatMinorUnits, intervalUnit } from "../../helpers/format-money";
import type { CheckoutPreview } from "../../types/checkout.types";
import type { BillingPlan } from "../../types/plan.types";

function SummaryRow({
	label,
	value,
	strong = false,
}: {
	label: string;
	value: string;
	strong?: boolean;
}) {
	return (
		<div className="flex items-center justify-between gap-4">
			<Typography.T4
				className={strong ? "font-semibold text-gray-950" : "text-gray-500"}
			>
				{label}
			</Typography.T4>
			<Typography.T4
				className={
					strong ? "font-semibold text-gray-950" : "font-medium text-gray-800"
				}
			>
				{value}
			</Typography.T4>
		</div>
	);
}

export function CheckoutOrderSummary({
	plan,
	preview,
	isLoading,
	errorMessage,
	addressComplete = true,
}: {
	plan: BillingPlan;
	preview: CheckoutPreview | undefined;
	isLoading: boolean;
	errorMessage: string | null;
	/**
	 * The billing address on the page is complete. Until then the tax line asks
	 * for it, whatever the quote holds for the address on file.
	 */
	addressComplete?: boolean;
}) {
	const cycleLabel = plan.interval === "annually" ? "Yearly" : "Monthly";
	const listPrice = `${formatMinorUnits(Math.round(plan.price * 100), plan.currency)} / ${intervalUnit(plan.interval)}`;

	const money = formatMinorUnits;

	// `not_collected`: no tax line at all. Otherwise the line shows the amount
	// only for a complete address that Stripe could price.
	const taxCollected =
		preview !== undefined && preview.tax_status !== "not_collected";
	const taxAmount =
		preview &&
		preview.tax_status === "calculated" &&
		addressComplete &&
		preview.tax_amount !== null
			? preview.tax_amount
			: null;
	// A quote made for the address on file must not show its tax as owed.
	const totalDueToday = preview
		? preview.total_due_today -
			(preview.tax_status === "calculated" && taxAmount === null
				? (preview.tax_amount ?? 0)
				: 0)
		: 0;

	return (
		<section
			aria-label="Order summary"
			className="flex flex-col gap-4 rounded-[12px] border border-gray-200 bg-white-base p-6"
		>
			<Typography.T2 weight="semibold" className="text-gray-950">
				Order summary
			</Typography.T2>
			<div className="flex flex-col gap-3">
				<SummaryRow label="Plan" value={plan.name} />
				<SummaryRow label="Billing cycle" value={cycleLabel} />
				<SummaryRow label="List price" value={listPrice} />
			</div>
			<div className="border-t border-gray-200 pt-4">
				{isLoading ? (
					<div className="flex flex-col gap-3">
						<Skeleton className="h-5 w-full" />
						<Skeleton className="h-5 w-full" />
						<Skeleton className="h-5 w-full" />
					</div>
				) : preview ? (
					<div className="flex flex-col gap-3">
						<SummaryRow
							label="Subtotal"
							value={money(preview.subtotal, preview.currency)}
						/>
						{taxCollected &&
							(taxAmount !== null ? (
								<SummaryRow label="Tax" value={money(taxAmount, preview.currency)} />
							) : (
								<Typography.T4 className="text-gray-500">
									Tax is calculated from your billing address.
								</Typography.T4>
							))}
						<SummaryRow
							label="Total due today"
							value={money(totalDueToday, preview.currency)}
							strong
						/>
						<SummaryRow
							label="Each renewal"
							value={`${money(preview.renewal_amount, preview.currency)} / ${intervalUnit(preview.renewal_interval)}`}
						/>
					</div>
				) : (
					errorMessage && (
						<Typography.T4 className="text-alert-500">{errorMessage}</Typography.T4>
					)
				)}
			</div>
		</section>
	);
}
