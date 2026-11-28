import { Button, Skeleton, Typography } from "@package/ui";
import { addressLines } from "../../helpers/billing-address";
import { taxIdTypeLabel } from "../../helpers/tax-id-types";
import { useBillingAccess } from "../../hooks/custom/use-billing-access";
import { useBillingDetailsEditDialog } from "../../hooks/dialog/use-subscription-dialog";
import { useBillingDetails } from "../../hooks/query/use-billing-details.query";
import type { BillingDetails } from "../../types/billing-details.types";
import { BillingDetailsForm } from "./billing-details-form";

const VERIFICATION_COPY: Record<string, string> = {
	pending: "Verification pending",
	verified: "Verified",
	unverified: "Not verified",
	unavailable: "Couldn't be verified",
};

function DetailRow({
	label,
	children,
}: {
	label: string;
	children: React.ReactNode;
}) {
	return (
		<div className="flex flex-col gap-0.5">
			<Typography.T5 className="text-gray-500">{label}</Typography.T5>
			{children}
		</div>
	);
}

function NotAdded() {
	return <Typography.T4 className="text-gray-400">Not added</Typography.T4>;
}

function BillingDetailsView({ details }: { details: BillingDetails }) {
	const lines = addressLines(details.address);
	const taxId = details.tax_ids[0] ?? null;
	return (
		<div className="flex flex-col gap-4">
			<DetailRow label="Company name">
				{details.company_name ? (
					<Typography.T4 className="text-gray-800">
						{details.company_name}
					</Typography.T4>
				) : (
					<NotAdded />
				)}
			</DetailRow>
			<DetailRow label="Billing contact (email)">
				{details.billing_contact_email ? (
					<Typography.T4 className="text-gray-800">
						{details.billing_contact_email}
					</Typography.T4>
				) : (
					<NotAdded />
				)}
			</DetailRow>
			<DetailRow label="Billing address">
				{lines.length > 0 ? (
					<div className="flex flex-col">
						{lines.map((line) => (
							<Typography.T4 key={line} className="text-gray-800">
								{line}
							</Typography.T4>
						))}
					</div>
				) : (
					<NotAdded />
				)}
			</DetailRow>
			<DetailRow label="Tax ID">
				{taxId ? (
					<Typography.T4 className="text-gray-800">
						{taxIdTypeLabel(taxId.type)} ending {taxId.last4}
						{taxId.verification_status &&
							VERIFICATION_COPY[taxId.verification_status] &&
							` · ${VERIFICATION_COPY[taxId.verification_status]}`}
					</Typography.T4>
				) : (
					<NotAdded />
				)}
			</DetailRow>
		</div>
	);
}

/**
 * Settings tab card. Everyone with View billing sees the saved details;
 * only Manage billing gets Edit (the server enforces it as well).
 */
export function BillingDetailsCard() {
	const { access } = useBillingAccess();
	const editing = useBillingDetailsEditDialog();
	const { data, isLoading, isError } = useBillingDetails({
		enabled: access !== "blocked",
	});
	const details = data?.data?.data;
	const canEdit = access === "full";
	const isEditing = canEdit && editing.isOpen && details !== undefined;

	return (
		<section
			aria-label="Billing details"
			className="rounded-[12px] border border-gray-300 bg-white-base px-6 py-5 flex flex-col gap-5"
		>
			<div className="flex items-start justify-between gap-4">
				<div className="flex flex-col gap-1">
					<Typography.T2 weight="semibold" className="text-gray-800">
						Billing details
					</Typography.T2>
					<Typography.T4 className="text-gray-500">
						The company name, address and tax ID that appear on your invoices.
					</Typography.T4>
				</div>
				{canEdit && details && !isEditing && (
					<Button
						variant="secondary"
						className="w-fit"
						onClick={() => editing.open()}
					>
						Edit
					</Button>
				)}
			</div>
			{isLoading ? (
				<Skeleton className="h-32 w-full" />
			) : isError || !details ? (
				<Typography.T4 className="text-alert-500">
					Couldn't load your billing details. Refresh the page to try again.
				</Typography.T4>
			) : isEditing ? (
				<BillingDetailsForm details={details} onDone={editing.close} />
			) : (
				<BillingDetailsView details={details} />
			)}
		</section>
	);
}
