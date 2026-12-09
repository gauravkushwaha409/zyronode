import { Badge, Button, type ColumnDef, Table, Typography } from "@package/ui";
import { useState } from "react";
import { useSubscriptionsQuery } from "../hooks/use-subscriptions";
import type { Subscription } from "../types";
import {
	CreateSubscriptionDialog,
	EditSubscriptionDialog,
} from "./subscription-form-dialog";

const formatPrice = (minorUnits: number) => String(minorUnits);

const formatPriceCurrency = (minorUnits: number) =>
	new Intl.NumberFormat("en-US", {
		style: "currency",
		currency: "USD",
	}).format(minorUnits / 100);

export function SubscriptionsList() {
	const [isCreateOpen, setIsCreateOpen] = useState(false);
	const [editing, setEditing] = useState<Subscription | null>(null);
	const subscriptionsQuery = useSubscriptionsQuery();
	const subscriptions = subscriptionsQuery.data?.data.data.items ?? [];
	const columns: ColumnDef<Subscription>[] = [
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
			header: "",
			cell: ({ row }) => (
				<Button
					size="xs"
					variant="outline"
					onClick={() => setEditing(row.original)}
				>
					Edit
				</Button>
			),
		},
	];

	return (
		<div className="space-y-4 p-6">
			<div className="flex items-center justify-between">
				<div>
					<Typography.T1 weight="semibold">
						Billing & Subscription Plans
					</Typography.T1>
					<Typography.T3 className="text-gray-500">
						Create and manage the subscriptions offered by the SaaS platform.
					</Typography.T3>
				</div>
				<Button onClick={() => setIsCreateOpen(true)}>Create subscription</Button>
			</div>
			<Table
				data={subscriptions}
				columns={columns}
				getRowId={(subscription) => subscription.id}
				isPending={subscriptionsQuery.isLoading}
				isError={subscriptionsQuery.isError}
				emptyState={
					<Typography.T4 className="text-gray-500">
						No subscriptions configured.
					</Typography.T4>
				}
			/>
			{isCreateOpen && (
				<CreateSubscriptionDialog onClose={() => setIsCreateOpen(false)} />
			)}
			{editing !== null && (
				<EditSubscriptionDialog
					subscription={editing}
					onClose={() => setEditing(null)}
				/>
			)}
		</div>
	);
}
