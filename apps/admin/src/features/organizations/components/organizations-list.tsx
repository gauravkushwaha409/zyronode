import {
	Badge,
	type BadgeProps,
	Button,
	type ColumnDef,
	DropdownWrapper,
	Input,
	Table,
	type TriggerButtonProps,
	Typography,
} from "@package/ui";
import { useEffect, useState } from "react";
import { TablePagination } from "@/components/shared/table-pagination";
import { useSubscriptionsQuery } from "@/features/plans/hooks/use-subscriptions";
import { useAdminOrganizationsQuery } from "../hooks/use-admin-organizations";
import type { AdminOrganization } from "../types";
import { ChangeOrganizationPlanDialog } from "./change-organization-plan-dialog";

const PAGE_SIZE = 10;

const planVariants: Record<string, BadgeProps["variant"]> = {
	FREE: "secondary",
	STARTER: "info",
	PRO: "magenta",
	ENTERPRISE: "success",
};

function formatDate(value: string) {
	return new Intl.DateTimeFormat(undefined, {
		dateStyle: "medium",
	}).format(new Date(value));
}

function OrganizationActionsTrigger({
	isOpen,
	selectedItem: _selectedItem,
	children: _children,
	...props
}: TriggerButtonProps<string>) {
	return (
		<Button
			{...props}
			icon="vertical-3-dot-menu"
			variant="ghost"
			size="icon-xs"
			selected={isOpen}
			aria-label="Organization actions"
		/>
	);
}

function createColumns(
	onChangePlan: (organization: AdminOrganization.Row) => void,
	openActions: string | null,
	setOpenActions: (id: string | null) => void,
): ColumnDef<AdminOrganization.Row>[] {
	return [
		{
			id: "name",
			header: "Organization",
			size: 260,
			cell: ({ row }) => (
				<div className="min-w-0">
					<p className="truncate font-medium text-gray-950">{row.original.name}</p>
					<p className="truncate text-gray-500">
						{row.original.website ?? "No website"}
					</p>
				</div>
			),
		},
		{
			id: "plan",
			header: "Plan",
			size: 110,
			cell: ({ row }) => (
				<Badge
					variant={
						planVariants[row.original.plan?.slug.toUpperCase() ?? ""] ?? "secondary"
					}
					size="sm"
				>
					{row.original.plan?.name ?? "No plan"}
				</Badge>
			),
		},
		{
			id: "members",
			header: "Members",
			size: 90,
			cell: ({ row }) => row.original._count.members,
		},
		{
			id: "visitors",
			header: "Visitors",
			size: 90,
			cell: ({ row }) => row.original._count.visitors,
		},
		{
			id: "conversations",
			header: "Conversations",
			size: 120,
			cell: ({ row }) => row.original._count.conversations,
		},
		{
			id: "status",
			header: "Status",
			size: 100,
			cell: ({ row }) => (
				<Badge
					variant={row.original.isActive ? "success" : "alert-shade"}
					size="sm"
				>
					{row.original.isActive ? "Active" : "Inactive"}
				</Badge>
			),
		},
		{
			id: "createdAt",
			header: "Created",
			size: 130,
			cell: ({ row }) => formatDate(row.original.createdAt),
		},
		{
			id: "actions",
			header: "",
			size: 60,
			cell: ({ row }) => {
				const organization = row.original;
				const items = [
					{
						value: "change-plan",
						label: "Change plan",
						leftIcon: { name: "plan" as const, size: 16 },
						onClick: () => onChangePlan(organization),
					},
				];
				return (
					<DropdownWrapper
						dropdown={{
							items,
							flatItems: [...items],
							currentValue: undefined,
							selectedItem: undefined,
							onChange: () => setOpenActions(null),
							open: openActions === organization.id,
							setOpen: (open) => setOpenActions(open ? organization.id : null),
						}}
						TriggerButton={OrganizationActionsTrigger}
					/>
				);
			},
		},
	];
}

export function OrganizationsList() {
	const [page, setPage] = useState(1);
	const [search, setSearch] = useState("");
	const [debouncedSearch, setDebouncedSearch] = useState("");
	const [organizationForPlan, setOrganizationForPlan] =
		useState<AdminOrganization.Row | null>(null);
	const [openActions, setOpenActions] = useState<string | null>(null);

	useEffect(() => {
		const timeout = setTimeout(() => setDebouncedSearch(search.trim()), 300);
		return () => clearTimeout(timeout);
	}, [search]);

	const organizationsQuery = useAdminOrganizationsQuery({
		page,
		limit: PAGE_SIZE,
		search: debouncedSearch || undefined,
	});
	const subscriptionsQuery = useSubscriptionsQuery();

	const items = organizationsQuery.data?.data.data ?? [];
	const pagination = organizationsQuery.data?.data.pagination;
	const totalPages = Math.max(pagination?.total_pages ?? 1, 1);
	const subscriptions = subscriptionsQuery.data?.data.data.items ?? [];

	function openPlanDialog(organization: AdminOrganization.Row) {
		setOrganizationForPlan(organization);
	}

	return (
		<div className="space-y-4 p-6">
			<div>
				<Typography.T1 weight="semibold" className="text-gray-950">
					Organizations
				</Typography.T1>
				<Typography.T3 className="mt-2 text-gray-500">
					Manage every organization on the platform.
				</Typography.T3>
			</div>

			<Input
				value={search}
				onChange={(event) => {
					setSearch(event.target.value);
					setPage(1);
				}}
				placeholder="Search by name, website, or industry"
				className="max-w-sm"
			/>

			<Table
				data={items}
				columns={createColumns(openPlanDialog, openActions, setOpenActions)}
				getRowId={(organization) => organization.id}
				isPending={organizationsQuery.isPending}
				isError={organizationsQuery.isError}
				emptyState={
					<Typography.T4 className="text-gray-500">
						No organizations found.
					</Typography.T4>
				}
			/>

			<TablePagination
				page={page}
				total={pagination?.total ?? 0}
				totalPages={totalPages}
				onPageChange={setPage}
				itemLabel="organization"
			/>

			{organizationForPlan && (
				<ChangeOrganizationPlanDialog
					organization={organizationForPlan}
					subscriptions={subscriptions}
					onClose={() => setOrganizationForPlan(null)}
				/>
			)}
		</div>
	);
}
