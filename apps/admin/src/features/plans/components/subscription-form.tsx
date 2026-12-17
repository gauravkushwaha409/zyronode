import {
	FormInput,
	FormSelect,
	FormTextarea,
	useFormContext,
	useWatch,
} from "@package/form";
import { Button, Typography } from "@package/ui";
import { useEffect, useMemo } from "react";
import {
	useStripePricesQuery,
	useStripeProductsQuery,
} from "@/features/billing/hooks";
import type { Price } from "../../billing/types/price";
import type { Product } from "../../billing/types/product";
import type { SubscriptionFormSchema } from "../schema/subscription.schema";
import type { Subscription } from "../types/subscription.types";

const NONE = "__none__";

type SelectOption = {
	value: string;
	label: React.ReactNode;
};

function productOptionLabel(product: Product): React.ReactNode {
	return (
		<span className="flex flex-col gap-0.5">
			<span>{product.name}</span>
			<span className="font-mono text-xs text-gray-500">{product.id}</span>
		</span>
	);
}

function priceProductId(price: Price): string {
	return typeof price.product === "string" ? price.product : price.product.id;
}

function stripeProductOptions(
	products: Product[],
	currentValue: string,
): SelectOption[] {
	const hasCurrent =
		currentValue === "" || products.some((p) => p.id === currentValue);

	return [
		{ value: NONE, label: "None" },
		...(!hasCurrent && currentValue
			? [{ value: currentValue, label: <span>{currentValue}</span> }]
			: []),
		...products.map((product) => ({
			value: product.id,
			label: productOptionLabel(product),
		})),
	];
}

function StripeProductSelect({ products }: { products: Product[] }) {
	const currentValue = useWatch<SubscriptionFormSchema>({
		name: "stripeProductId",
		defaultValue: "",
	});

	return (
		<FormSelect
			name="stripeProductId"
			label="Stripe Product ID"
			hint="The Stripe product linked to this subscription."
			options={stripeProductOptions(products, currentValue as string)}
			placeholder="Select a Stripe product"
		/>
	);
}

function pickPriceForProduct(
	prices: Price[],
	productId: string,
	interval: "month" | "year",
) {
	const matches = prices.filter(
		(p) => priceProductId(p) === productId && p.recurring?.interval === interval,
	);
	if (matches.length === 0) return undefined;
	// Prefer active, then most recently created.
	return (
		matches.find((p) => p.active) ??
		[...matches].sort((a, b) => b.created - a.created)[0]
	);
}

export function SubscriptionForm({
	subscription,
	isPending = false,
}: {
	subscription?: Subscription;
	isPending?: boolean;
}) {
	const { setValue } = useFormContext<SubscriptionFormSchema>();
	const stripeProductsQuery = useStripeProductsQuery();
	const stripePricesQuery = useStripePricesQuery();
	const stripeProducts = useMemo(
		() => stripeProductsQuery.data?.data.data ?? [],
		[stripeProductsQuery.data?.data.data],
	);
	const stripePrices = useMemo(
		() => stripePricesQuery.data?.data.data ?? [],
		[stripePricesQuery.data?.data.data],
	);

	const selectedProductId =
		(useWatch<SubscriptionFormSchema>({ name: "stripeProductId" }) as string) ||
		"";

	useEffect(() => {
		if (!selectedProductId || selectedProductId === NONE) return;

		const monthly = pickPriceForProduct(stripePrices, selectedProductId, "month");
		const annual = pickPriceForProduct(stripePrices, selectedProductId, "year");

		if (monthly?.unit_amount != null) {
			setValue("monthlyPrice", monthly.unit_amount / 100, {
				shouldDirty: true,
				shouldValidate: true,
			});
			setValue("stripeMonthlyPriceId", monthly.id, {
				shouldDirty: true,
				shouldValidate: true,
			});
		}

		if (annual?.unit_amount != null) {
			setValue("annualPrice", annual.unit_amount / 100, {
				shouldDirty: true,
				shouldValidate: true,
			});
			setValue("stripeAnnualPriceId", annual.id, {
				shouldDirty: true,
				shouldValidate: true,
			});
		}
	}, [selectedProductId, stripePrices, setValue]);

	return (
		<div className="flex flex-col gap-4">
			<FormInput name="name" label="Subscription name" placeholder="e.g. Pro" />
			<FormTextarea
				name="description"
				label="Description"
				placeholder="What this subscription is for"
			/>

			<div className="flex flex-col gap-3">
				<Typography.T4 weight="semibold" className="text-gray-950">
					Pricing
				</Typography.T4>
				<StripeProductSelect products={stripeProducts} />
				<FormInput
					name="monthlyPrice"
					label="Monthly price"
					placeholder="0.00"
					hint="Auto-filled from the selected Stripe monthly price"
					inputProps={{
						type: "number",
						min: 0,
						step: "0.01",
						readOnly: true,
						disabled: true,
					}}
				/>
				<FormInput
					name="annualPrice"
					label="Annual price"
					placeholder="0.00"
					hint="Auto-filled from the selected Stripe annual price"
					inputProps={{
						type: "number",
						min: 0,
						step: "0.01",
						readOnly: true,
						disabled: true,
					}}
				/>
			</div>

			<div className="flex flex-col gap-3">
				<Typography.T4 weight="semibold" className="text-gray-950">
					Usage limits
				</Typography.T4>
				<FormInput
					name="maxMembers"
					label="Maximum members"
					placeholder="Unlimited"
					inputProps={{
						type: "number",
						min: 0,
					}}
				/>
				<FormInput
					name="maxVisitors"
					label="Maximum visitors"
					placeholder="Unlimited"
					inputProps={{
						type: "number",
						min: 0,
					}}
				/>
			</div>

			<div className="flex justify-end gap-2 pt-2">
				<Button variant="secondary" size="sm" type="button">
					Cancel
				</Button>
				<Button size="sm" isPending={isPending} type="submit">
					{subscription ? "Save changes" : "Create subscription"}
				</Button>
			</div>
		</div>
	);
}
