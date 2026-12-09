import { FormInput, FormSelect, FormTextarea, useFormContext, useWatch } from "@package/form";
import { Button, Typography } from "@package/ui";
import { useEffect, useMemo } from "react";
import {
	useStripePriceQuery,
	useStripePricesQuery,
	useStripeProductsQuery,
} from "@/features/billing/hooks/use-stripe-catalog";
import type { StripeCatalog } from "@/features/billing/types";
import type { SubscriptionFormSchema } from "../schema/subscription.schema";
import type { Subscription } from "../types";

const NONE = "__none__";

type SelectOption = {
	value: string;
	label: React.ReactNode;
};

function productOptionLabel(product: StripeCatalog.Product): React.ReactNode {
	return (
		<span className="flex flex-col gap-0.5">
			<span>{product.name}</span>
			<span className="font-mono text-xs text-gray-500">{product.id}</span>
		</span>
	);
}

function priceOptionLabel(price: StripeCatalog.Price): React.ReactNode {
	return (
		<span className="flex flex-col gap-0.5">
			<span>
				{formatStripeAmount(price)} {formatStripeInterval(price)}
			</span>
			<span className="font-mono text-xs text-gray-500">{price.id}</span>
		</span>
	);
}

function priceProductId(price: StripeCatalog.Price): string {
	return typeof price.product === "string" ? price.product : price.product.id;
}

function formatStripeAmount(price: StripeCatalog.Price): string {
	if (price.unit_amount == null) return "—";
	return `${(price.unit_amount / 100).toFixed(2)} ${price.currency.toUpperCase()}`;
}

function formatStripeInterval(price: StripeCatalog.Price): string {
	if (!price.recurring) return "one-time";
	const count =
		price.recurring.interval_count > 1
			? `${price.recurring.interval_count} `
			: "";
	return `per ${count}${price.recurring.interval}`;
}

function stripeProductOptions(
	products: StripeCatalog.Product[],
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

function stripePriceOptions(
	prices: StripeCatalog.Price[],
	currentValue: string,
	productId: string,
	interval: "month" | "year",
): SelectOption[] {
	const options = prices.filter(
		(p) =>
			(!productId || priceProductId(p) === productId) &&
			p.recurring?.interval === interval,
	);
	const hasCurrent =
		currentValue === "" || options.some((p) => p.id === currentValue);

	return [
		{ value: NONE, label: "None" },
		...(!hasCurrent && currentValue
			? [{ value: currentValue, label: <span>{currentValue}</span> }]
			: []),
		...options.map((price) => ({
			value: price.id,
			label: priceOptionLabel(price),
		})),
	];
}

function StripeProductSelect({
	products,
}: {
	products: StripeCatalog.Product[];
}) {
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

function StripePriceSelect({
	label,
	hint,
	prices,
	productId,
	interval,
}: {
	label: string;
	hint?: string;
	prices: StripeCatalog.Price[];
	productId: string;
	interval: "month" | "year";
}) {
	const fieldName =
		interval === "month" ? "stripeMonthlyPriceId" : "stripeAnnualPriceId";
	const currentValue = useWatch<SubscriptionFormSchema>({
		name: fieldName,
		defaultValue: "",
	});

	const priceQuery = useStripePriceQuery(currentValue as string);

	const selected =
		priceQuery.data?.data.data ?? prices.find((p) => p.id === currentValue);

	const selectOptions = stripePriceOptions(
		prices,
		currentValue as string,
		productId,
		interval,
	);

	return (
		<div className="flex flex-col gap-1.5">
			<FormSelect
				name={fieldName}
				label={label}
				hint={hint}
				options={selectOptions}
				placeholder="Select a Stripe price"
			/>
			{selected ? (
				<Typography.T4 className="text-gray-500">
					{formatStripeAmount(selected)} {formatStripeInterval(selected)} ·{" "}
					{selected.active ? "active" : "inactive"} ·{" "}
					<span className="font-mono">{selected.id}</span>
				</Typography.T4>
			) : null}
		</div>
	);
}

function priceMatchesProduct(
	price: StripeCatalog.Price,
	productId: string,
	interval: "month" | "year",
) {
	return (
		priceProductId(price) === productId &&
		price.recurring?.interval === interval
	);
}

function pickPriceForProduct(
	prices: StripeCatalog.Price[],
	productId: string,
	interval: "month" | "year",
) {
	const matches = prices.filter((p) => priceMatchesProduct(p, productId, interval));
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
	const { setValue, getValues } = useFormContext<SubscriptionFormSchema>();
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
		(useWatch<SubscriptionFormSchema>({ name: "stripeProductId" }) as string) || "";
	const selectedMonthlyPriceId =
		(useWatch<SubscriptionFormSchema>({ name: "stripeMonthlyPriceId" }) as string) || "";
	const selectedAnnualPriceId =
		(useWatch<SubscriptionFormSchema>({ name: "stripeAnnualPriceId" }) as string) || "";

	useEffect(() => {
		// When no product is selected, don't force-clear price fields (user may set manually).
		if (!selectedProductId || selectedProductId === NONE) return;

		const monthly = pickPriceForProduct(stripePrices, selectedProductId, "month");
		const annual = pickPriceForProduct(stripePrices, selectedProductId, "year");

		const currentMonthly = (getValues("stripeMonthlyPriceId") as string) || "";
		const currentAnnual = (getValues("stripeAnnualPriceId") as string) || "";

		const monthlyMatches =
			currentMonthly &&
			stripePrices.some(
				(p) => p.id === currentMonthly && priceMatchesProduct(p, selectedProductId, "month"),
			);
		const annualMatches =
			currentAnnual &&
			stripePrices.some(
				(p) => p.id === currentAnnual && priceMatchesProduct(p, selectedProductId, "year"),
			);

		if (!monthlyMatches) {
			setValue("stripeMonthlyPriceId", monthly?.id ?? "", { shouldDirty: true, shouldValidate: true });
			if (monthly?.unit_amount != null) {
				setValue("monthlyPrice", monthly.unit_amount / 100, { shouldDirty: true, shouldValidate: true });
			}
		}

		if (!annualMatches) {
			setValue("stripeAnnualPriceId", annual?.id ?? "", { shouldDirty: true, shouldValidate: true });
			if (annual?.unit_amount != null) {
				setValue("annualPrice", annual.unit_amount / 100, { shouldDirty: true, shouldValidate: true });
			}
		}
	}, [selectedProductId, stripePrices, getValues, setValue]);

	useEffect(() => {
		// Auto-fill monthly price from the selected Stripe monthly price.
		if (!selectedMonthlyPriceId || selectedMonthlyPriceId === NONE) return;
		const price = stripePrices.find((p) => p.id === selectedMonthlyPriceId);
		if (price?.unit_amount != null) {
			setValue("monthlyPrice", price.unit_amount / 100, {
				shouldDirty: true,
				shouldValidate: true,
			});
		}
	}, [selectedMonthlyPriceId, stripePrices, setValue]);

	useEffect(() => {
		// Auto-fill annual price from the selected Stripe annual price.
		if (!selectedAnnualPriceId || selectedAnnualPriceId === NONE) return;
		const price = stripePrices.find((p) => p.id === selectedAnnualPriceId);
		if (price?.unit_amount != null) {
			setValue("annualPrice", price.unit_amount / 100, {
				shouldDirty: true,
				shouldValidate: true,
			});
		}
	}, [selectedAnnualPriceId, stripePrices, setValue]);

	return (
		<div className="flex flex-col gap-4">
			<FormInput name="name" label="Subscription name" placeholder="e.g. Pro" />
			<FormInput name="slug" label="Slug" placeholder="e.g. pro" />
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
					disabled={!!subscription}
					hint="Auto-filled from the selected Stripe monthly price"
					inputProps={{
						type: "number",
						min: 0,
						step: "0.01",
					}}
				/>
				<FormInput
					name="annualPrice"
					label="Annual price"
					placeholder="0.00"
					disabled={!!subscription}
					hint="Auto-filled from the selected Stripe annual price"
					inputProps={{
						type: "number",
						min: 0,
						step: "0.01",
					}}
				/>
				<StripePriceSelect
					label="Stripe monthly Price ID"
					hint="Recurring Stripe Price ID."
					prices={stripePrices}
					productId={selectedProductId === NONE ? "" : selectedProductId}
					interval="month"
				/>
				<StripePriceSelect
					label="Stripe annual Price ID"
					hint="Recurring Stripe Price ID."
					prices={stripePrices}
					productId={selectedProductId === NONE ? "" : selectedProductId}
					interval="year"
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
