import type {
	StripeAddressElementChangeEvent,
	StripeAddressElementOptions,
} from "@stripe/stripe-js";
import type {
	BillingAddress,
	BillingDetails,
} from "../types/billing-details.types";

export type AddressElementDefaults = NonNullable<
	StripeAddressElementOptions["defaultValues"]
>;

type AddressElementValue = StripeAddressElementChangeEvent["value"];

/** The address and company name from the Address Element, empty fields dropped. */
export function fromAddressElement(value: AddressElementValue): {
	address: BillingAddress;
	companyName: string | undefined;
} {
	const { address } = value;
	const pick = (text: string | null | undefined) => {
		const trimmed = text?.trim();
		return trimmed ? trimmed : undefined;
	};
	const line1 = pick(address.line1);
	const line2 = pick(address.line2);
	const city = pick(address.city);
	const state = pick(address.state);
	const postalCode = pick(address.postal_code);
	return {
		address: {
			country: address.country,
			...(line1 ? { line1 } : {}),
			...(line2 ? { line2 } : {}),
			...(city ? { city } : {}),
			...(state ? { state } : {}),
			...(postalCode ? { postal_code: postalCode } : {}),
		},
		companyName: pick(value.name),
	};
}

/** Prefill for the Address Element from the saved billing details. */
export function toAddressElementDefaults(
	details: BillingDetails | undefined,
): AddressElementDefaults {
	const saved = details?.address;
	return {
		name: details?.company_name ?? null,
		...(saved
			? {
					address: {
						country: saved.country,
						line1: saved.line1,
						line2: saved.line2,
						city: saved.city,
						state: saved.state,
						postal_code: saved.postal_code,
					},
				}
			: {}),
	};
}

/** A stable string for query keys: the same address always gives the same key. */
export function addressKey(address: BillingAddress | null): string | undefined {
	if (!address) return undefined;
	return [
		address.country,
		address.line1,
		address.line2,
		address.city,
		address.state,
		address.postal_code,
	]
		.map((part) => part ?? "")
		.join("|");
}

const ADDRESS_FIELDS = [
	["line1", "line1"],
	["line2", "line2"],
	["city", "city"],
	["state", "state"],
	["postal_code", "postal_code"],
] as const;

/** Address as display lines for the read-only view. */
export function addressLines(address: BillingDetails["address"]): string[] {
	if (!address) return [];
	const [street1, street2, city, state, postal] = ADDRESS_FIELDS.map(
		([key]) => address[key],
	);
	const regionLine = [city, state, postal].filter(Boolean).join(", ");
	return [street1, street2, regionLine, address.country].filter(
		(line): line is string => Boolean(line),
	);
}
