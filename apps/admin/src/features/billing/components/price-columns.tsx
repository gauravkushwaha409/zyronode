import { Badge, Button, type ColumnDef } from "@package/ui";
import type { Price } from "../types/price";

function productName(product: Price["product"]) {
	if (typeof product === "string") return product;
	return product.name || product.id;
}

function formatAmount(unitAmount: number | null) {
	if (unitAmount == null) return "—";
	return String(unitAmount);
}

function formatCurrency(unitAmount: number | null, currency: string) {
	if (unitAmount == null) return "—";
	return new Intl.NumberFormat("en-US", {
		style: "currency",
		currency: currency.toUpperCase(),
	}).format(unitAmount / 100);
}

function formatInterval(price: Price) {
	if (!price.recurring) return "One-time";
	const { interval, interval_count } = price.recurring;
	if (interval_count > 1) return `Every ${interval_count} ${interval}s`;
	if (interval === "month") return "Monthly";
	if (interval === "year") return "Yearly";
	return interval;
}

function formatDate(unixSeconds: number) {
	return new Date(unixSeconds * 1000).toLocaleDateString("en-US", {
		year: "numeric",
		month: "short",
		day: "numeric",
	});
}

export function getPriceColumns({
	openEdit,
	archivePrice,
	updatePrice,
}: {
	openEdit: (id: string) => void;
	archivePrice: ReturnType<typeof import("../hooks").useArchivePriceMutation>;
	updatePrice: ReturnType<typeof import("../hooks").useUpdatePriceMutation>;
}): ColumnDef<Price>[] {
	return [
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
			cell: ({ row }) => formatAmount(row.original?.unit_amount / 100),
		},
		{
			id: "amountFormatted",
			header: "Amount ($)",
			cell: ({ row }) =>
				formatCurrency(row.original?.unit_amount, row.original?.currency),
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
		{
			id: "actions",
			header: "Actions",
			cell: ({ row }) => {
				const isActive = row.original.active;
				return (
					<div className="flex gap-2">
						<Button
							size="xs"
							variant="secondary"
							onClick={() => openEdit(row.original.id)}
						>
							Edit
						</Button>
						<Button
							size="xs"
							variant={isActive ? "alert" : "success"}
							onClick={() => {
								if (isActive) {
									archivePrice.mutate(row.original.id);
								} else {
									updatePrice.mutate({
										id: row.original.id,
										payload: { active: true },
									});
								}
							}}
						>
							{isActive ? "Deactivate" : "Activate"}
						</Button>
					</div>
				);
			},
		},
	];
}
