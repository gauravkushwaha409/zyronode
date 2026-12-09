import {
	useForm,
	FormWrapper,
	FormCheckbox,
	FormInput,
	FormSelect,
} from "@package/form";
import { Button, toast } from "@package/ui";
import type { StripeCatalog } from "../types";

type PriceFormMode = "create" | "edit";

interface PriceFormValues {
	product?: string;
	amount?: string;
	currency?: string;
	interval?: string;
	nickname?: string;
	active?: boolean;
}

interface PriceFormProps {
	mode: PriceFormMode;
	products: StripeCatalog.Product[];
	price?: StripeCatalog.Price;
	isPending?: boolean;
	onSubmit: (payload: any) => void;
	onClose: () => void;
}

function productName(product: StripeCatalog.Price["product"]) {
	if (typeof product === "string") return product;
	return product.name || product.id;
}

function formatAmount(unitAmount: number | null, currency: string) {
	if (unitAmount == null) return "—";
	return new Intl.NumberFormat("en-US", {
		style: "currency",
		currency: currency.toUpperCase(),
	}).format(unitAmount / 100);
}

function formatInterval(price: StripeCatalog.Price) {
	if (!price.recurring) return "One-time";
	const { interval, interval_count } = price.recurring;
	if (interval_count > 1) return `Every ${interval_count} ${interval}s`;
	if (interval === "month") return "Monthly";
	if (interval === "year") return "Yearly";
	return interval;
}

export function PriceForm({
	mode,
	products,
	price,
	isPending,
	onSubmit,
	onClose,
}: PriceFormProps) {
	const methods = useForm<PriceFormValues>({
		defaultValues: mode === "create"
			? { product: "", amount: "", currency: "usd", interval: "month" }
			: {
					nickname: price?.nickname ?? "",
					active: price?.active ?? true,
			  },
	});

	const handleSubmit = methods.handleSubmit((data: PriceFormValues) => {
		if (mode === "create") {
			const amount = Number(data.amount);
			if (!data.product || !Number.isInteger(amount) || amount <= 0) {
				toast.error("Select a product and enter a valid amount in minor currency units");
				return;
			}
			onSubmit({
				product: data.product,
				unit_amount: amount,
				currency: (data.currency ?? "usd").toLowerCase(),
				recurring: { interval: data.interval ?? "month" },
			});
		} else {
			onSubmit({
				nickname: data.nickname || undefined,
				active: data.active,
			});
		}
	});

	return (
		<FormWrapper<PriceFormValues>
			useFormMethods={methods}
			formProps={{ onSubmit: handleSubmit }}
		>
			{mode === "create" ? (
				<div className="grid grid-cols-2 gap-4">
					<div className="col-span-2 flex flex-col gap-1.5">
						<FormSelect
							name="product"
							label="Product"
							options={products.map((p) => ({
								value: p.id,
								label: `${p.name} (${p.id})`,
							}))}
							emptyMessage="No products found. Create one in the Products tab first."
						/>
					</div>
					<div className="flex flex-col gap-1.5">
						<FormInput
							name="amount"
							label="Amount (minor units)"
							inputProps={{ type: "number", min: 1 }}
							placeholder="e.g. 2000"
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
						/>
					</div>
				</div>
			) : (
				<>
					<div className="col-span-2 flex flex-col gap-1.5">
						<label className="text-sm text-gray-600">Price ID</label>
						<p className="font-mono text-xs text-gray-500">{price?.id}</p>
					</div>
					<div className="col-span-2 flex flex-col gap-1.5">
						<label className="text-sm text-gray-600">Product</label>
						<p className="text-gray-950">
							{productName(price?.product as any)}
						</p>
					</div>
					<div className="flex flex-col gap-1.5">
						<label className="text-sm text-gray-600">Amount</label>
						<p className="text-gray-950">
							{formatAmount(price?.unit_amount ?? null, price?.currency ?? "usd")}
						</p>
					</div>
					<div className="flex flex-col gap-1.5">
						<label className="text-sm text-gray-600">Billing interval</label>
						<p className="text-gray-950">
							{formatInterval(price as StripeCatalog.Price)}
						</p>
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
				</>
			)}

			<div className="flex justify-end gap-2 pt-4">
				<Button type="button" variant="secondary" size="sm" onClick={onClose}>
					Cancel
				</Button>
				<Button type="submit" size="sm" disabled={isPending}>
					{mode === "create" ? "Create price" : "Save changes"}
				</Button>
			</div>
		</FormWrapper>
	);
}
