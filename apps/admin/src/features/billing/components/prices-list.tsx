import { Button, Table, Typography } from "@package/ui";
import { useState } from "react";
import {
	useArchivePriceMutation,
	useStripePricesQuery,
	useStripeProductsQuery,
	useUpdatePriceMutation,
} from "../hooks";
import {
	usePriceCreateDialog,
	usePriceEditDialog,
} from "../hooks/use-price-dialog";
import { getPriceColumns } from "./price-columns";
import { CreatePriceDialog, EditPriceDialog } from "./price-dialog";

export function PricesList() {
	const pricesQuery = useStripePricesQuery();
	const productsQuery = useStripeProductsQuery();
	const products = productsQuery.data?.data.data ?? [];
	const allPrices = pricesQuery.data?.data.data ?? [];
	const archivePrice = useArchivePriceMutation();
	const updatePrice = useUpdatePriceMutation();

	const { isOpen: isCreateOpen, open: openCreate } = usePriceCreateDialog();
	const { isOpen: isEditOpen, id, open: openEdit } = usePriceEditDialog();

	const editingPrice = id ? allPrices.find((p) => p.id === id) : null;

	const [intervalFilter, setIntervalFilter] = useState<
		"all" | "month" | "year" | "one_time"
	>("all");

	const prices = allPrices.filter((price) => {
		if (intervalFilter === "all") return true;
		if (intervalFilter === "one_time") return !price.recurring;
		return price.recurring?.interval === intervalFilter;
	});

	const columns = getPriceColumns({
		openEdit,
		archivePrice,
		updatePrice,
	});

	return (
		<div className="flex flex-col gap-4">
			<div className="flex items-center justify-between">
				<div className="flex items-center gap-2">
					<Typography.T3 className="text-gray-500">
						Prices synced from your Stripe account.
					</Typography.T3>
					<div className="flex items-center gap-1">
						<Button
							size="xs"
							variant="secondary"
							selected={intervalFilter === "all"}
							onClick={() => setIntervalFilter("all")}
						>
							All ({allPrices.length})
						</Button>
						<Button
							size="xs"
							variant="secondary"
							selected={intervalFilter === "month"}
							onClick={() => setIntervalFilter("month")}
						>
							Monthly
						</Button>
						<Button
							size="xs"
							variant="secondary"
							selected={intervalFilter === "year"}
							onClick={() => setIntervalFilter("year")}
						>
							Yearly
						</Button>
						<Button
							size="xs"
							variant="secondary"
							selected={intervalFilter === "one_time"}
							onClick={() => setIntervalFilter("one_time")}
						>
							One-time
						</Button>
					</div>
				</div>
				<Button onClick={openCreate}>Create price</Button>
			</div>
			{isCreateOpen && <CreatePriceDialog products={products} />}
			{isEditOpen && editingPrice && (
				<EditPriceDialog price={editingPrice} products={products} />
			)}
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
