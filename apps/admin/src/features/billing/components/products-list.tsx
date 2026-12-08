import {
	Badge,
	Button,
	type ColumnDef,
	DialogWrapper,
	Input,
	Label,
	Table,
	Textarea,
	Typography,
	toast,
} from "@package/ui";
import { useState } from "react";
import {
	useStripeCatalogMutation,
	useStripeProductsQuery,
} from "../hooks/use-stripe-catalog";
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
	const products = productsQuery.data?.data.data ?? [];
	const mutation = useStripeCatalogMutation();
	const [open, setOpen] = useState(false);
	const [editing, setEditing] = useState<StripeCatalog.Product | null>(null);
	const [form, setForm] = useState({ name: "", description: "" });
	const createProduct = () => {
		const name = form.name.trim();
		if (!name) {
			toast.error("Product name is required");
			return;
		}
		mutation.mutate(
			{
				action: editing ? "updateProduct" : "createProduct",
				id: editing?.id,
				payload: { name, description: form.description.trim() || undefined },
			},
			{
				onSuccess: () => {
					toast.success(
						editing ? "Product updated successfully" : "Product created successfully",
					);
					setOpen(false);
					setEditing(null);
					setForm({ name: "", description: "" });
				},
				onError: () =>
					toast.error(
						editing ? "Unable to update product" : "Unable to create product",
					),
			},
		);
	};
	const openCreate = () => {
		setEditing(null);
		setForm({ name: "", description: "" });
		setOpen(true);
	};
	const openEdit = (product: StripeCatalog.Product) => {
		setEditing(product);
		setForm({ name: product.name, description: product.description ?? "" });
		setOpen(true);
	};
	const columns: ColumnDef<StripeCatalog.Product>[] = [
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
							onClick={() => openEdit(row.original)}
						>
							Edit
						</Button>
						<Button
							size="xs"
							variant={isActive ? "alert" : "success"}
							onClick={() =>
								mutation.mutate({
									action: isActive ? "archiveProduct" : "updateProduct",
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
				<Typography.T3 className="text-gray-500">
					Products synced from your Stripe account.
				</Typography.T3>
				<Button onClick={openCreate}>Create product</Button>
			</div>
			<DialogWrapper
				open={open}
				onOpenChange={(value) => {
					setOpen(value);
					if (!value) setEditing(null);
				}}
				title={editing ? "Edit product" : "Create product"}
				description={
					editing
						? "Update this Stripe product."
						: "Create a product in your Stripe catalog."
				}
				footer={
					<div className="flex justify-end gap-2">
						<Button variant="secondary" size="sm" onClick={() => setOpen(false)}>
							Cancel
						</Button>
						<Button size="sm" isPending={mutation.isPending} onClick={createProduct}>
							{editing ? "Save changes" : "Create product"}
						</Button>
					</div>
				}
			>
				<div className="flex flex-col gap-4">
					<div className="flex flex-col gap-1.5">
						<Label>Product name</Label>
						<Input
							placeholder="e.g. Starter"
							value={form.name}
							onChange={(e) => setForm({ ...form, name: e.target.value })}
						/>
					</div>
					<div className="flex flex-col gap-1.5">
						<Label>Description</Label>
						<Textarea
							placeholder="Describe this product"
							value={form.description}
							onChange={(e) => setForm({ ...form, description: e.target.value })}
						/>
					</div>
				</div>
			</DialogWrapper>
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
