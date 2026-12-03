/** Formats an amount in minor units (cents), as the checkout API returns. */
export function formatMinorUnits(amount: number, currency: string) {
	return new Intl.NumberFormat("en-US", {
		style: "currency",
		currency: currency.toUpperCase(),
	}).format(amount / 100);
}

/** `renewal_interval` / plan intervals -> the unit shown after a price. */
export function intervalUnit(interval: string): "year" | "month" {
	return interval === "annually" || interval === "yearly" || interval === "year"
		? "year"
		: "month";
}
