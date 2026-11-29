import {
	Badge,
	Button,
	type ColumnDef,
	cn,
	DialogWrapper,
	Input,
	Label,
	Table,
	Textarea,
	Typography,
	toast,
} from "@package/ui";
import type { ReactNode } from "react";
import { useState } from "react";
import {
	useAdminPlansQuery,
	useCreateAdminPlanMutation,
	useUpdateAdminPlanMutation,
} from "../hooks/use-admin-plans";
import type { AdminPlan, PlanPayload } from "../types";

function Field({
	label,
	hint,
	className,
	children,
}: {
	label: string;
	hint?: string;
	className?: string;
	children: ReactNode;
}) {
	return (
		<div className={cn("flex flex-col gap-1.5", className)}>
			<Label className="typo-t3 text-gray-600">{label}</Label>
			{children}
			{hint ? <p className="typo-t4 text-gray-500">{hint}</p> : null}
		</div>
	);
}

function SectionTitle({ children }: { children: ReactNode }) {
	return (
		<Typography.T4 weight="semibold" className="text-gray-950">
			{children}
		</Typography.T4>
	);
}

const formatPrice = (minorUnits: number) => (minorUnits / 100).toFixed(2);

interface PlanFormValues {
	name: string;
	slug: string;
	description: string;
	monthlyPrice: number;
	annualPrice: number;
	stripeMonthlyPriceId: string;
	stripeAnnualPriceId: string;
	stripeProductId: string;
	maxMembers?: number;
	maxVisitors?: number;
	isActive: boolean;
}

function toFormValues(plan?: AdminPlan): PlanFormValues {
	return {
		name: plan?.name ?? "",
		slug: plan?.slug ?? "",
		description: plan?.description ?? "",
		monthlyPrice: (plan?.monthlyPrice ?? 0) / 100,
		annualPrice: (plan?.annualPrice ?? 0) / 100,
		stripeMonthlyPriceId: plan?.stripeMonthlyPriceId ?? "",
		stripeAnnualPriceId: plan?.stripeAnnualPriceId ?? "",
		stripeProductId: plan?.stripeProductId ?? "",
		maxMembers: plan?.maxMembers ?? undefined,
		maxVisitors: plan?.maxVisitors ?? undefined,
		isActive: plan?.isActive ?? true,
	};
}

function toPayload(values: PlanFormValues): PlanPayload {
	return {
		name: values.name.trim(),
		slug: values.slug.trim(),
		description: values.description.trim() || undefined,
		monthlyPrice: Math.round((values.monthlyPrice || 0) * 100),
		annualPrice: Math.round((values.annualPrice || 0) * 100),
		stripeMonthlyPriceId: values.stripeMonthlyPriceId.trim() || undefined,
		stripeAnnualPriceId: values.stripeAnnualPriceId.trim() || undefined,
		stripeProductId: values.stripeProductId.trim() || undefined,
		maxMembers: values.maxMembers,
		maxVisitors: values.maxVisitors,
		isActive: values.isActive,
	};
}

function PlanForm({
	plan,
	onClose,
}: {
	plan?: AdminPlan;
	onClose: () => void;
}) {
	const [form, setForm] = useState<PlanFormValues>(() => toFormValues(plan));
	const createMutation = useCreateAdminPlanMutation();
	const updateMutation = useUpdateAdminPlanMutation(plan?.id ?? "");
	const isPending = createMutation.isPending || updateMutation.isPending;
	const set = <K extends keyof PlanFormValues>(
		key: K,
		value: PlanFormValues[K],
	) => setForm((current) => ({ ...current, [key]: value }));

	const submit = () => {
		const mutation = plan ? updateMutation : createMutation;
		mutation.mutate(toPayload(form), {
			onSuccess: () => {
				toast.success(
					plan ? "Plan updated successfully" : "Plan created successfully",
				);
				onClose();
			},
			onError: () => toast.error("Unable to save plan"),
		});
	};

	return (
		<DialogWrapper
			open
			onOpenChange={(open) => !open && onClose()}
			title={plan ? "Edit plan" : "Create plan"}
			description="Configure pricing and usage limits for this SaaS plan."
			footer={
				<div className="flex justify-end gap-2">
					<Button variant="secondary" size="sm" onClick={onClose}>
						Cancel
					</Button>
					<Button size="sm" isPending={isPending} onClick={submit}>
						{plan ? "Save changes" : "Create plan"}
					</Button>
				</div>
			}
		>
			<div className="flex flex-col gap-5">
				<div className="grid grid-cols-2 gap-4">
					<Field label="Plan name">
						<Input
							placeholder="e.g. Pro"
							value={form.name}
							onChange={(e) => set("name", e.target.value)}
						/>
					</Field>
					<Field label="Slug">
						<Input
							placeholder="e.g. pro"
							value={form.slug}
							onChange={(e) => set("slug", e.target.value)}
						/>
					</Field>
					<Field label="Description" className="col-span-2">
						<Textarea
							placeholder="What this plan is for"
							value={form.description}
							onChange={(e) => set("description", e.target.value)}
						/>
					</Field>
				</div>

				<div className="flex flex-col gap-3">
					<SectionTitle>Pricing</SectionTitle>
					<div className="grid grid-cols-2 gap-4">
						<Field label="Stripe Product ID" hint="The Stripe product linked to this subscription.">
							<Input value={form.stripeProductId} onChange={(e) => set("stripeProductId", e.target.value)} placeholder="prod_..." />
						</Field>
					</div>
					<div className="grid grid-cols-2 gap-4">
						<Field label="Monthly price" hint="Charged every month.">
							<Input
								type="number"
								min={0}
								step="0.01"
								placeholder="0.00"
								value={form.monthlyPrice}
								onChange={(e) => set("monthlyPrice", Number(e.target.value))}
							/>
						</Field>
						<Field label="Annual price" hint="Charged once per year.">
							<Input
								type="number"
								min={0}
								step="0.01"
								placeholder="0.00"
								value={form.annualPrice}
								onChange={(e) => set("annualPrice", Number(e.target.value))}
							/>
						</Field>
					</div>
					<div className="grid grid-cols-2 gap-4">
						<Field label="Stripe monthly Price ID" hint="Recurring Stripe Price ID.">
							<Input
								value={form.stripeMonthlyPriceId}
								onChange={(e) => set("stripeMonthlyPriceId", e.target.value)}
								placeholder="price_..."
							/>
						</Field>
						<Field label="Stripe annual Price ID" hint="Recurring Stripe Price ID.">
							<Input
								value={form.stripeAnnualPriceId}
								onChange={(e) => set("stripeAnnualPriceId", e.target.value)}
								placeholder="price_..."
							/>
						</Field>
					</div>
				</div>

				<div className="flex flex-col gap-3">
					<SectionTitle>Usage limits</SectionTitle>
					<div className="grid grid-cols-2 gap-4">
						<Field label="Maximum members" hint="Leave blank for unlimited.">
							<Input
								type="number"
								min={0}
								placeholder="Unlimited"
								value={form.maxMembers ?? ""}
								onChange={(e) =>
									set("maxMembers", e.target.value ? Number(e.target.value) : undefined)
								}
							/>
						</Field>
						<Field label="Maximum visitors" hint="Leave blank for unlimited.">
							<Input
								type="number"
								min={0}
								placeholder="Unlimited"
								value={form.maxVisitors ?? ""}
								onChange={(e) =>
									set("maxVisitors", e.target.value ? Number(e.target.value) : undefined)
								}
							/>
						</Field>
					</div>
				</div>
			</div>
		</DialogWrapper>
	);
}

export function PlansList() {
	const [editing, setEditing] = useState<AdminPlan | null | undefined>(
		undefined,
	);
	const plansQuery = useAdminPlansQuery();
	const plans = plansQuery.data?.data.data.items ?? [];
	const columns: ColumnDef<AdminPlan>[] = [
		{
			id: "name",
			header: "Plan",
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
			id: "annual",
			header: "Annual",
			cell: ({ row }) => formatPrice(row.original.annualPrice),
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
						Create and manage the plans offered by the SaaS platform.
					</Typography.T3>
				</div>
				<Button onClick={() => setEditing(null)}>Create plan</Button>
			</div>
			<Table
				data={plans}
				columns={columns}
				getRowId={(plan) => plan.id}
				isPending={plansQuery.isLoading}
				isError={plansQuery.isError}
				emptyState={
					<Typography.T4 className="text-gray-500">
						No plans configured.
					</Typography.T4>
				}
			/>
			{editing !== undefined && (
				<PlanForm
					plan={editing ?? undefined}
					onClose={() => setEditing(undefined)}
				/>
			)}
		</div>
	);
}
