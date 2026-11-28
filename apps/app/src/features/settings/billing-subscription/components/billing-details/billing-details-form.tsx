import {
	FormCheckbox,
	FormInput,
	FormSelect,
	FormWrapper,
} from "@package/form";
import { Button, Typography, toast } from "@package/ui";
import { Elements } from "@stripe/react-stripe-js";
import { useMemo, useState } from "react";
import { toAddressElementDefaults } from "../../helpers/billing-address";
import {
	CHECKOUT_ERROR_CODE,
	checkoutErrorMessage,
	getErrorCode,
} from "../../helpers/checkout-errors";
import { getStripe, PAYMENTS_UNAVAILABLE_COPY } from "../../helpers/stripe";
import {
	taxIdTypeLabel,
	taxIdTypesForCountry,
} from "../../helpers/tax-id-types";
import { useStripeAppearance } from "../../hooks/custom/use-stripe-appearance";
import { useBillingDetailsForm } from "../../hooks/form-handler/use-billing-details.form";
import { useSaveBillingDetailsMutation } from "../../hooks/mutation/use-save-billing-details.mutation";
import type {
	BillingDetails,
	SaveBillingDetailsMutation,
} from "../../types/billing-details.types";
import {
	BillingAddressElement,
	type BillingAddressEntry,
} from "./billing-address-element";

const FORM_ID = "billing-details-form";

/** Edit form for Manage billing: address, company name and the tax ID. */
export function BillingDetailsForm({
	details,
	onDone,
}: {
	details: BillingDetails;
	onDone: () => void;
}) {
	const stripePromise = useMemo(() => getStripe(), []);
	const stripeAppearance = useStripeAppearance();
	const { form } = useBillingDetailsForm(details);
	const save = useSaveBillingDetailsMutation();
	const existingTaxId = details.tax_ids[0] ?? null;

	// The saved address counts as entered until the member edits it.
	const [entry, setEntry] = useState<BillingAddressEntry | null>(() => {
		const saved = details.address;
		if (!saved?.line1) return null;
		return {
			complete: true,
			country: saved.country,
			companyName: details.company_name ?? undefined,
			address: {
				country: saved.country,
				...(saved.line1 ? { line1: saved.line1 } : {}),
				...(saved.line2 ? { line2: saved.line2 } : {}),
				...(saved.city ? { city: saved.city } : {}),
				...(saved.state ? { state: saved.state } : {}),
				...(saved.postal_code ? { postal_code: saved.postal_code } : {}),
			},
		};
	});
	const [formError, setFormError] = useState<string | null>(null);
	const [addressSaved, setAddressSaved] = useState(false);

	const country = entry?.country ?? details.address?.country;
	const taxIdTypes = taxIdTypesForCountry(country);
	const removeTaxId = form.watch("removeTaxId");

	const handleSubmit = form.handleSubmit((values) => {
		setFormError(null);
		setAddressSaved(false);
		if (!entry?.complete || !entry.address) {
			setFormError("Enter your billing address.");
			return;
		}
		const value = values.taxIdValue?.trim();
		// Untouched: omit `tax_id` so the saved one is kept. Removed: null.
		// Entered: the new value replaces it.
		const taxId =
			values.removeTaxId && existingTaxId
				? { tax_id: null }
				: value && values.taxIdType
					? { tax_id: { type: values.taxIdType, value } }
					: {};
		save.mutate(
			{
				company_name: entry.companyName ?? null,
				billing_contact_email: values.billingContactEmail?.trim() || null,
				address: entry.address,
				...taxId,
			},
			{
				onSuccess: () => {
					toast.success("Billing details saved");
					onDone();
				},
				onError: (error: SaveBillingDetailsMutation.ErrorResponseType) => {
					const code = getErrorCode(error);
					if (code === CHECKOUT_ERROR_CODE.TAX_ID_INVALID) {
						// The address was saved before the tax ID was checked.
						setAddressSaved(true);
						form.setError("taxIdValue", {
							message: checkoutErrorMessage(error),
						});
						return;
					}
					setFormError(checkoutErrorMessage(error));
				},
			},
		);
	});

	if (!stripePromise) {
		return (
			<Typography.T4 role="alert" className="text-gray-500">
				Billing details can't be shown right now. {PAYMENTS_UNAVAILABLE_COPY}
			</Typography.T4>
		);
	}

	return (
		<FormWrapper
			useFormMethods={form}
			formProps={{ onSubmit: handleSubmit, id: FORM_ID }}
			className="flex flex-col gap-5"
		>
			<FormInput
				name="billingContactEmail"
				label="Billing contact (email)"
				placeholder="billing@yourcompany.com"
				inputProps={{ autoComplete: "off" }}
				disabled={save.isPending}
			/>

			<Elements stripe={stripePromise} options={{ appearance: stripeAppearance }}>
				<BillingAddressElement
					defaultValues={toAddressElementDefaults(details)}
					onChange={setEntry}
				/>
			</Elements>

			<div className="flex flex-col gap-4 border-t border-gray-200 pt-5">
				<Typography.T3 weight="semibold" className="text-gray-800">
					Tax ID
				</Typography.T3>
				{existingTaxId && (
					<Typography.T4 className="text-gray-500">
						Saved: {taxIdTypeLabel(existingTaxId.type)} ending {existingTaxId.last4}.
						Leave the fields empty to keep it, or enter a new one to replace it.
					</Typography.T4>
				)}
				<FormSelect
					name="taxIdType"
					label="Tax ID type"
					placeholder={
						taxIdTypes.length > 0
							? "Select a type"
							: "No tax ID types for this country"
					}
					options={taxIdTypes.map((option) => ({
						label: option.label,
						value: option.value,
					}))}
					disabled={taxIdTypes.length === 0 || removeTaxId || save.isPending}
				/>
				<FormInput
					name="taxIdValue"
					label="Tax ID"
					placeholder="e.g. DE123456789"
					disabled={removeTaxId || save.isPending}
					inputProps={{ autoComplete: "off" }}
				/>
				{existingTaxId && <FormCheckbox name="removeTaxId" label="Remove tax ID" />}
			</div>

			{addressSaved && (
				<Typography.T4 role="status" className="text-gray-600">
					Your billing address was saved. The tax ID was not.
				</Typography.T4>
			)}
			{formError && (
				<Typography.T4 role="alert" className="text-alert-500">
					{formError}
				</Typography.T4>
			)}

			<div className="flex justify-end gap-3">
				<Button
					type="button"
					variant="secondary"
					className="w-fit"
					disabled={save.isPending}
					onClick={onDone}
				>
					Cancel
				</Button>
				<Button
					type="submit"
					form={FORM_ID}
					className="w-fit"
					disabled={!entry?.complete}
					isPending={save.isPending}
				>
					Save billing details
				</Button>
			</div>
		</FormWrapper>
	);
}
