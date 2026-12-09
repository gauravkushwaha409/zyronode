import { Badge, Button, type ColumnDef } from "@package/ui";
import type { Subscription } from "../types";

function formatPrice(minorUnits: number) {
	return String(minorUnits);
}

function formatPriceCurrency(minorUnits: number) {
	return new Intl.NumberFormat("en-US", {
		style: "currency",
		currency: "USD",
	}).format(minorUnits / 100);
}

export function getSubscriptionColumns({
	openEdit,
}: {
	openEdit: (id: string) => void;
}): ColumnDef<Subscription>[] {
	return [
		{
			id: "name",
			header: "Subscription",
			cell: ({ row }) => (
				<div>
					<p className="font-semibold text-gray-950">{row.original.name}</p>
					<p className="text-xs text-gray-500">{row.original.slug}</p>
				</div>
			),
		},
		{
			id: "monthly",
			header: "Monthly",
			cell: ({ row }) => formatPrice(row.original.monthlyPrice),
		},
		{
			id: "monthlyFormatted",
			header: "Monthly ($)",
			cell: ({ row }) => formatPriceCurrency(row.original.monthlyPrice),
		},
		{
			id: "annual",
			header: "Annual",
			cell: ({ row }) => formatPrice(row.original.annualPrice),
		},
		{
			id: "annualFormatted",
			header: "Annual ($)",
			cell: ({ row }) => formatPriceCurrency(row.original.annualPrice),
		},
		{
			id: "status",
			header: "Status",
			cell: ({ row }) => (
				<Badge variant={row.original.isActive ? "success" : "secondary"} size="sm">
					{row.original.isActive ? "Active" : "Inactive"}
				</Badge>
			),
		},
		{
			id: "actions",
			header: "Actions",
			cell: ({ row }) => (
				<div className="flex gap-2">
					<Button
						size="xs"
						variant="outline"
						onClick={() => openEdit(row.original.id)}
					>
						Edit
					</Button>
				</div>
			),
		},
	];
}
