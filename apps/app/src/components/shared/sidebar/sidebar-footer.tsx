import type { TriggerButtonProps } from "@package/ui";
import {
	Avatar,
	Button,
	cn,
	DropdownWrapper,
	Icon,
	Typography,
} from "@package/ui";
import { useNavigate, useParams } from "@tanstack/react-router";
import { useSidebarDropdown } from "@/components/shared/sidebar/hooks/use-sidebar-dropdown";
import type { MeQuery } from "@/features/auth/types";
import { useCurrentSubscription } from "@/features/settings/billing-subscription/hooks/query/use-current-subscription.query";

interface SidebarFooterProps {
	open: boolean;
	userData: MeQuery.MeQueryAxiosResponse | undefined;
}

export function SidebarFooter({
	open: sidebarOpen,
	userData,
}: SidebarFooterProps) {
	const navigate = useNavigate();
	const { organization } = useParams({ strict: false });
	const subscriptionQuery = useCurrentSubscription({
		refetchOnMount: "always",
	});
	const subscription = subscriptionQuery.data?.data?.data;
	const profile = userData?.data?.data?.profile;
	const firstName = userData?.data?.data?.firstName ?? "";
	const lastName = userData?.data?.data?.lastName ?? "";
	const email = userData?.data?.data?.email ?? "";
	const fullName =
		firstName || lastName ? `${firstName} ${lastName}`.trim() : email;

	const dropdown = useSidebarDropdown();

	const TriggerButton = ({
		selectedItem: _selectedItem,
		isOpen: _isOpen,
		...props
	}: TriggerButtonProps<string>) => (
		<button
			type="button"
			className={cn(
				"group flex w-full items-center gap-3 rounded-[6px] p-1 -m-1 enabled:hover:bg-gray-fill-50",
				!sidebarOpen && "cursor-default opacity-50 pointer-events-none",
			)}
			{...props}
		>
			<Avatar
				key={profile}
				size="xl"
				fallbackType="icon"
				image={profile ?? undefined}
				className="bg-gray-200"
			/>
			<section
				className={cn(
					"flex flex-1 items-center gap-1 overflow-hidden whitespace-nowrap",
					sidebarOpen ? "max-w-40 opacity-100" : "max-w-0 opacity-0",
				)}
			>
				<div className="flex-1 flex flex-col text-start overflow-hidden">
					<Typography.T3 weight="medium" className="text-gray-950 truncate max-w-32">
						{fullName}
					</Typography.T3>
					<Typography.T5
						weight="regular"
						className="text-gray-400 truncate max-w-32"
					>
						{email}
					</Typography.T5>
				</div>
				<Icon
					name="arrow-up"
					size={12}
					className="shrink-0 text-gray-400 transition-transform group-data-[state=open]:rotate-180"
				/>
			</section>
		</button>
	);

	return (
		<section className="px-3 shrink-0 flex flex-col gap-4">
			{sidebarOpen && (
				<div className="rounded-lg border border-primary-100 bg-primary-25 p-3">
					<div className="flex items-center gap-2.5">
						<span className="flex size-9.5 items-center justify-center rounded-full border border-gray-200 bg-white-base text-primary-500">
							<Icon name="plan" size={20} />
						</span>
						<div className="min-w-0">
							<Typography.T5 className="text-gray-500">Current Plan:</Typography.T5>
							<Typography.T5 weight="semibold" className="truncate text-gray-950">
								{subscriptionQuery.isPending
									? "Loading…"
									: (subscription?.plan_name ?? "No plan")}
							</Typography.T5>
						</div>
					</div>
					<Button
						variant="outline"
						size="sm"
						className="mt-3 w-full bg-white-base"
						disabled={!organization}
						onClick={() =>
							organization &&
							navigate({
								to: "/$organization/settings/organization-settings/billing-and-subscription",
								params: { organization },
							})
						}
					>
						View subscription
					</Button>
				</div>
			)}
			<DropdownWrapper
				dropdown={dropdown}
				TriggerButton={TriggerButton}
				dropdownMenuContentProps={{ className: "w-56" }}
			/>
		</section>
	);
}
