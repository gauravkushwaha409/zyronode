import {
	FormCheckbox,
	FormInput,
	FormSelect,
	useFormContext,
} from "@package/form";
import type { Product } from "../types/product";

interface PriceFormProps {
	products: Product[];
	isDisabled?: boolean;
}

export function PriceForm({
	products,
	isDisabled = false,
}: PriceFormProps) {
	useFormContext<{
		product: string;
		amount: string;
		currency: string;
		interval: string;
		nickname: string;
		active: boolean;
	}>();

	const productOptions = products.map((p) => ({
		value: p.id,
		label: `${p.name} (${p.id})`,
	}));

	return (
		<div className="grid grid-cols-2 gap-4">
			<div className="col-span-2 flex flex-col gap-1.5">
				<FormSelect
					name="product"
					label="Product"
					options={productOptions}
					emptyMessage="No products found. Create one in the Products tab first."
					disabled={isDisabled}
				/>
			</div>
			<div className="flex flex-col gap-1.5">
				<FormInput
					name="amount"
					label="Amount (minor units)"
					placeholder="e.g. 2000"
					inputProps={{ type: "number", min: 1 }}
					disabled={isDisabled}
				/>
			</div>
			<div className="flex flex-col gap-1.5">
				<FormSelect
					name="currency"
					label="Currency"
					options={[
						{ value: "usd", label: "USD" },
						{ value: "eur", label: "EUR" },
						{ value: "gbp", label: "GBP" },
						{ value: "cad", label: "CAD" },
						{ value: "aud", label: "AUD" },
						{ value: "jpy", label: "JPY" },
						{ value: "inr", label: "INR" },
						{ value: "npr", label: "NPR" },
						{ value: "sgd", label: "SGD" },
						{ value: "aed", label: "AED" },
					]}
					disabled={isDisabled}
				/>
			</div>
			<div className="flex flex-col gap-1.5">
				<FormSelect
					name="interval"
					label="Interval"
					options={[
						{ value: "month", label: "Monthly" },
						{ value: "year", label: "Yearly" },
					]}
					disabled={isDisabled}
				/>
			</div>
			<div className="col-span-2 flex flex-col gap-1.5">
				<FormInput
					name="nickname"
					label="Nickname (internal display name)"
					placeholder="e.g. Pro Monthly"
				/>
			</div>
			<div className="flex items-center gap-2">
				<FormCheckbox name="active" label="Active" />
			</div>
		</div>
	);
}
