import {
	Badge,
	Button,
	type ColumnDef,
	Table,
	Typography,
	toast,
} from "@package/ui";
import {
	useArchiveProductMutation,
	useStripeProductsQuery,
	useUpdateProductMutation,
} from "../hooks";
import {
	useProductCreateDialog,
	useProductEditDialog,
} from "../hooks/use-product-dialog";
import type { Product } from "../types/product";
import { CreateProductDialog, EditProductDialog } from "./product-dialog";

function formatDate(unixSeconds: number) {
	return new Date(unixSeconds * 1000).toLocaleDateString("en-US", {
		year: "numeric",
		month: "short",
		day: "numeric",
	});
}

export function ProductsList() {
	const productsQuery = useStripeProductsQuery();
	const products = productsQuery.data?.data.data ?? [];
	const archiveProduct = useArchiveProductMutation();
	const updateProduct = useUpdateProductMutation();

	const { isOpen: isCreateOpen, open: openCreate } = useProductCreateDialog();
	const { isOpen: isEditOpen, id, open: openEdit } = useProductEditDialog();

	const editing = id ? products.find((p) => p.id === id) : null;

	const columns: ColumnDef<Product>[] = [
		{
			id: "name",
			header: "Product",
			cell: ({ row }) => (
				<p className="font-semibold text-gray-950">{row.original.name}</p>
			),
		},
		{
			id: "productId",
			header: "Product ID",
			cell: ({ row }) => {
				const handleCopy = async () => {
					await navigator.clipboard.writeText(row.original.id);
					toast.success("Product ID copied");
				};
				return (
					<div className="flex items-center gap-2 font-mono text-xs text-gray-500">
						{row.original.id}
						<Button size="xs" variant="secondary" onClick={handleCopy}>
							Copy
						</Button>
					</div>
				);
			},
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
									archiveProduct.mutate(row.original.id);
								} else {
									updateProduct.mutate({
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

	return (
		<div className="flex flex-col gap-4">
			<div className="flex items-center justify-between">
				<Typography.T3 className="text-gray-500">
					Products synced from your Stripe account.
				</Typography.T3>
				<Button onClick={openCreate}>Create product</Button>
			</div>
			{isCreateOpen && <CreateProductDialog />}
			{isEditOpen && editing && <EditProductDialog product={editing} />}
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
