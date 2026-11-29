import { Badge, type ColumnDef, Table, Typography } from "@package/ui";
import { useStripePricesQuery } from "../hooks/use-stripe-catalog";
import type { StripeCatalog } from "../types";

function formatDate(unixSeconds: number) {
	return new Date(unixSeconds * 1000).toLocaleDateString("en-US", {
		year: "numeric",
		month: "short",
		day: "numeric",
	});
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

export function PricesList() {
	const pricesQuery = useStripePricesQuery();
	const prices = pricesQuery.data?.data.data.items ?? [];
	const columns: ColumnDef<StripeCatalog.Price>[] = [
		{
			id: "price",
			header: "Price",
			cell: ({ row }) => (
				<p className="font-mono text-xs text-gray-700">{row.original.id}</p>
			),
		},
		{
			id: "product",
			header: "Product",
			cell: ({ row }) => (
				<p className="font-semibold text-gray-950">
					{productName(row.original.product)}
				</p>
			),
		},
		{
			id: "amount",
			header: "Amount",
			cell: ({ row }) =>
				formatAmount(row.original.unit_amount, row.original.currency),
		},
		{
			id: "interval",
			header: "Billing",
			cell: ({ row }) => formatInterval(row.original),
		},
		{
			id: "status",
			header: "Status",
			cell: ({ row }) => (
				<Badge variant={row.original.active ? "success" : "secondary"} size="sm">
					{row.original.active ? "Active" : "Inactive"}
				</Badge>
			),
		},
		{
			id: "created",
			header: "Created",
			cell: ({ row }) => formatDate(row.original.created),
		},
	];

	return (
		<div className="flex flex-col gap-4">
			<Typography.T3 className="text-gray-500">
				Prices synced from your Stripe account.
			</Typography.T3>
			<Table
				data={prices}
				columns={columns}
				getRowId={(price) => price.id}
				isPending={pricesQuery.isLoading}
				isError={pricesQuery.isError}
				emptyState={
					<Typography.T4 className="text-gray-500">
						No Stripe prices found.
					</Typography.T4>
				}
			/>
		</div>
	);
}
