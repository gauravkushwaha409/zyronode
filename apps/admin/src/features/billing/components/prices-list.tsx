import { useState } from "react";
import {
	Badge,
	Button,
	type ColumnDef,
	DialogWrapper,
	Table,
	Typography,
	cn,
	toast,
} from "@package/ui";
import {
	useStripeCatalogMutation,
	useStripePricesQuery,
	useStripeProductsQuery,
} from "../hooks/use-stripe-catalog";
import { PriceForm } from "./price-form";
import type { StripeCatalog } from "../types";

function productName(product: StripeCatalog.Price["product"]) {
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
	const productsQuery = useStripeProductsQuery();
	const [createOpen, setCreateOpen] = useState(false);
	const [editOpen, setEditOpen] = useState(false);
	const [editingPrice, setEditingPrice] = useState<StripeCatalog.Price | null>(null);
	const [intervalFilter, setIntervalFilter] = useState<"all" | "month" | "year" | "one_time">(
		"all",
	);

	const products = productsQuery.data?.data.data ?? [];
	const allPrices = pricesQuery.data?.data.data ?? [];

	const prices = allPrices.filter((price) => {
		if (intervalFilter === "all") return true;
		if (intervalFilter === "one_time") return !price.recurring;
		return price.recurring?.interval === intervalFilter;
	});
	const mutation = useStripeCatalogMutation();

	const openEdit = (price: StripeCatalog.Price) => {
		setEditingPrice(price);
		setEditOpen(true);
	};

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
			cell: ({ row }) => formatAmount(row.original.unit_amount),
		},
		{
			id: "amountFormatted",
			header: "Amount ($)",
			cell: ({ row }) =>
				formatCurrency(row.original.unit_amount, row.original.currency),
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
							onClick={() => openEdit(row.original)}
						>
							Edit
						</Button>
						<Button
							size="xs"
							variant={isActive ? "alert" : "success"}
							onClick={() =>
								mutation.mutate({
									action: isActive ? "archivePrice" : "updatePrice",
									id: row.original.id,
									payload: isActive ? undefined : { active: true },
								})
							}
						>
							{isActive ? "Deactivate" : "Activate"}
						</Button>
					</div>
				);
			},
		},
	];

	return (
		<div className="flex flex-col gap-4">
			<div className="flex items-center justify-between">
				<div className="flex items-center gap-2">
					<Typography.T3 className="text-gray-500">
						Prices synced from your Stripe account.
					</Typography.T3>
					<div className="flex items-center gap-1">
						<button
							type="button"
							onClick={() => setIntervalFilter("all")}
							className={cn(
								"px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer",
								intervalFilter === "all"
									? "bg-gray-900 text-white"
									: "bg-gray-100 text-gray-600 hover:bg-gray-200",
							)}
						>
							All ({allPrices.length})
						</button>
						<button
							type="button"
							onClick={() => setIntervalFilter("month")}
							className={cn(
								"px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer",
								intervalFilter === "month"
									? "bg-gray-900 text-white"
									: "bg-gray-100 text-gray-600 hover:bg-gray-200",
							)}
						>
							Monthly
						</button>
						<button
							type="button"
							onClick={() => setIntervalFilter("year")}
							className={cn(
								"px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer",
								intervalFilter === "year"
									? "bg-gray-900 text-white"
									: "bg-gray-100 text-gray-600 hover:bg-gray-200",
							)}
						>
							Yearly
						</button>
						<button
							type="button"
							onClick={() => setIntervalFilter("one_time")}
							className={cn(
								"px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer",
								intervalFilter === "one_time"
									? "bg-gray-900 text-white"
									: "bg-gray-100 text-gray-600 hover:bg-gray-200",
							)}
						>
							One-time
						</button>
					</div>
				</div>
				<Button onClick={() => setCreateOpen(true)}>Create price</Button>
			</div>

			{/* Create Price Dialog */}
			<DialogWrapper
				open={createOpen}
				onOpenChange={setCreateOpen}
				title="Create price"
				description="Create a recurring Stripe price for an existing product."
			>
				<PriceForm
					mode="create"
					products={products}
					isPending={mutation.isPending}
					onSubmit={(payload) =>
						mutation.mutate(
							{ action: "createPrice", payload },
							{
								onSuccess: () => {
									setCreateOpen(false);
									toast.success("Price created successfully");
								},
								onError: (err) => {
									toast.error(
										err.response?.data?.error ||
											"Failed to create price"
									);
								},
							}
						)
					}
					onClose={() => setCreateOpen(false)}
				/>
			</DialogWrapper>

			{/* Edit Price Dialog */}
			<DialogWrapper
				open={editOpen}
				onOpenChange={setEditOpen}
				title="Edit price"
				description={editingPrice ? `Update details for price ${editingPrice.id}` : ""}
			>
				<PriceForm
					mode="edit"
					products={products}
					price={editingPrice ?? undefined}
					isPending={mutation.isPending}
					onSubmit={(payload) =>
						editingPrice &&
						mutation.mutate(
							{
								action: "updatePrice",
								id: editingPrice.id,
								payload,
							},
							{
								onSuccess: () => {
									setEditOpen(false);
									setEditingPrice(null);
									toast.success("Price updated successfully");
								},
								onError: (err) => {
									toast.error(
										err.response?.data?.error ||
											"Failed to update price"
									);
								},
							}
						)
					}
					onClose={() => {
						setEditOpen(false);
						setEditingPrice(null);
					}}
				/>
			</DialogWrapper>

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

function formatDate(unixSeconds: number) {
	return new Date(unixSeconds * 1000).toLocaleDateString("en-US", {
		year: "numeric",
		month: "short",
		day: "numeric",
	});
}
