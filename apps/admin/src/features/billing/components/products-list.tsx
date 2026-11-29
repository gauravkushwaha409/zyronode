import { Badge, type ColumnDef, Table, Typography } from "@package/ui";
import { useStripeProductsQuery } from "../hooks/use-stripe-catalog";
import type { StripeCatalog } from "../types";

function formatDate(unixSeconds: number) {
	return new Date(unixSeconds * 1000).toLocaleDateString("en-US", {
		year: "numeric",
		month: "short",
		day: "numeric",
	});
}

export function ProductsList() {
	const productsQuery = useStripeProductsQuery();
	const products = productsQuery.data?.data.data.items ?? [];
	const columns: ColumnDef<StripeCatalog.Product>[] = [
		{
			id: "name",
			header: "Product",
			cell: ({ row }) => (
				<div>
					<p className="font-semibold text-gray-950">{row.original.name}</p>
					<p className="font-mono text-xs text-gray-500">{row.original.id}</p>
				</div>
			),
		},
		{
			id: "description",
			header: "Description",
			cell: ({ row }) => (
				<p className="max-w-md truncate text-gray-600">
					{row.original.description || "—"}
				</p>
			),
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
				Products synced from your Stripe account.
			</Typography.T3>
			<Table
				data={products}
				columns={columns}
				getRowId={(product) => product.id}
				isPending={productsQuery.isLoading}
				isError={productsQuery.isError}
				emptyState={
					<Typography.T4 className="text-gray-500">
						No Stripe products found.
					</Typography.T4>
				}
			/>
		</div>
	);
}
