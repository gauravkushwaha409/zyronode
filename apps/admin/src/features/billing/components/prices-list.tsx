import {
	Badge,
	Button,
	type ColumnDef,
	DialogWrapper,
	Input,
	Label,
	Table,
	Typography,
	toast,
} from "@package/ui";
import { useState } from "react";
import {
	useStripeCatalogMutation,
	useStripePricesQuery,
} from "../hooks/use-stripe-catalog";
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
	const prices = pricesQuery.data?.data.data ?? [];
	const mutation = useStripeCatalogMutation();
	const [open, setOpen] = useState(false);
	const [form, setForm] = useState({
		product: "",
		amount: "",
		currency: "usd",
		interval: "month",
	});
	const createPrice = () => {
		const amount = Number(form.amount);
		if (!form.product.trim() || !Number.isInteger(amount) || amount <= 0) {
			toast.error("Enter a product and a valid amount in minor currency units");
			return;
		}
		mutation.mutate(
			{
				action: "createPrice",
				payload: {
					product: form.product.trim(),
					unit_amount: amount,
					currency: form.currency.toLowerCase(),
					recurring: { interval: form.interval },
				},
			},
			{
				onSuccess: () => {
					toast.success("Price created successfully");
					setOpen(false);
					setForm({ product: "", amount: "", currency: "usd", interval: "month" });
				},
				onError: () => toast.error("Unable to create price"),
			},
		);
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
		{
			id: "actions",
			header: "Actions",
			cell: ({ row }) => (
				<Button
					size="xs"
					variant="alert"
					onClick={() =>
						mutation.mutate({ action: "archivePrice", id: row.original.id })
					}
				>
					Archive
				</Button>
			),
		},
	];

	return (
		<div className="flex flex-col gap-4">
			<div className="flex items-center justify-between">
				<Typography.T3 className="text-gray-500">
					Prices synced from your Stripe account.
				</Typography.T3>
				<Button onClick={() => setOpen(true)}>Create price</Button>
			</div>
			<DialogWrapper
				open={open}
				onOpenChange={setOpen}
				title="Create price"
				description="Create a recurring Stripe price for an existing product."
				footer={
					<div className="flex justify-end gap-2">
						<Button variant="secondary" size="sm" onClick={() => setOpen(false)}>
							Cancel
						</Button>
						<Button size="sm" isPending={mutation.isPending} onClick={createPrice}>
							Create price
						</Button>
					</div>
				}
			>
				<div className="grid grid-cols-2 gap-4">
					<div className="col-span-2 flex flex-col gap-1.5">
						<Label>Stripe product ID</Label>
						<Input
							placeholder="prod_..."
							value={form.product}
							onChange={(e) => setForm({ ...form, product: e.target.value })}
						/>
					</div>
					<div className="flex flex-col gap-1.5">
						<Label>Amount (minor units)</Label>
						<Input
							type="number"
							min="1"
							value={form.amount}
							onChange={(e) => setForm({ ...form, amount: e.target.value })}
						/>
					</div>
					<div className="flex flex-col gap-1.5">
						<Label>Currency</Label>
						<Input
							value={form.currency}
							onChange={(e) => setForm({ ...form, currency: e.target.value })}
						/>
					</div>
					<div className="flex flex-col gap-1.5">
						<Label>Interval</Label>
						<select
							className="h-9 rounded-md border border-gray-300 px-3 text-sm"
							value={form.interval}
							onChange={(e) => setForm({ ...form, interval: e.target.value })}
						>
							<option value="month">Monthly</option>
							<option value="year">Yearly</option>
						</select>
					</div>
				</div>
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
