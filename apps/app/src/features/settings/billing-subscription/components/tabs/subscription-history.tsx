import { Avatar, Icon, Skeleton, Typography } from "@package/ui";
import { useParams } from "@tanstack/react-router";
import { useMemo } from "react";
import { useOrganizationMembersQuery } from "@/features/team-management";
import { formatDateTime } from "../../helpers/billing-dates";
import { describeSubscriptionEvent } from "../../helpers/describe-subscription-event";
import { useListWorkspacePlans } from "../../hooks/query/use-list-workspace-plans.query";
import { useSubscriptionHistoryQuery } from "../../hooks/query/use-subscription-history.query";
import type { BillingPlan } from "../../types/plan.types";

export function SubscriptionHistory() {
	const { data: historyResponse, isLoading: isHistoryLoading } =
		useSubscriptionHistoryQuery();
	const { data: plansResponse, isLoading: isPlansLoading } =
		useListWorkspacePlans();

	const plansById = useMemo(() => {
		const plans = plansResponse?.data?.data ?? [];
		return new Map<string, BillingPlan>(plans.map((plan) => [plan.id, plan]));
	}, [plansResponse]);

	const events = useMemo(() => {
		const rows = historyResponse?.data?.data?.items ?? [];
		return rows.map((row) => describeSubscriptionEvent(row, plansById));
	}, [historyResponse, plansById]);

	// Actor names for the avatars. A member not in the list falls back to a
	// generic person icon.
	const { organization } = useParams({ strict: false });
	const { data: membersResponse } = useOrganizationMembersQuery(
		organization ?? "",
	);
	const actorsById = useMemo(() => {
		const members = membersResponse?.data?.data ?? [];
		return new Map<string, EventActor>(
			members.map((member) => [
				member.user.id,
				{
					name:
						[member.user.firstName, member.user.lastName].filter(Boolean).join(" ") ||
						member.user.email,
					avatar: member.user.profile ?? null,
				},
			]),
		);
	}, [membersResponse]);
	const actorIdByEvent = useMemo(() => {
		const rows = historyResponse?.data?.data?.items ?? [];
		return new Map(rows.map((row) => [row.uuid, row.actor_id]));
	}, [historyResponse]);

	const isLoading = isHistoryLoading || isPlansLoading;

	return (
		<div className="py-6 px-11 space-y-6">
			<div className="space-y-1">
				<Typography.T2 weight="semibold" className="text-gray-950">
					View Subscription History
				</Typography.T2>
				<Typography.T4 className="text-gray-500 font-normal">
					A record of every plan, seat and billing-period change on this
					organization.
				</Typography.T4>
			</div>

			<div className="rounded-[12px] border border-gray-300 bg-white-base p-6">
				{isLoading ? (
					<div className="space-y-4">
						<Skeleton className="h-[80px] w-full" />
						<Skeleton className="h-[80px] w-full" />
					</div>
				) : events.length === 0 ? (
					<Typography.T4 className="text-gray-500">
						No subscription history yet.
					</Typography.T4>
				) : (
					<ol className="flex flex-col gap-4">
						{events.map((event, index) => {
							const actorId = actorIdByEvent.get(event.id) ?? null;
							return (
								<li key={event.id} className="flex min-h-[106px] gap-6">
									{/* Timeline: 16px dot and a 2px connector to the next event. */}
									<div className="flex w-5 shrink-0 flex-col items-center pt-2.5">
										<span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-primary-50">
											<span className="size-2 rounded-full bg-primary-500" />
										</span>
										{index < events.length - 1 && (
											<span className="-mb-4 w-0.5 flex-1 bg-gray-200" />
										)}
									</div>

									<div className="flex min-w-0 flex-1 gap-3.5">
										<EventAvatar
											actorId={actorId}
											actor={actorId === null ? null : actorsById.get(actorId)}
										/>
										<div className="flex min-w-0 flex-1 flex-col gap-2.5">
											<div className="flex flex-col gap-0.5">
												<Typography.T2 weight="semibold" className="text-gray-950">
													{event.title}
												</Typography.T2>
												<Typography.T5 className="text-gray-500">
													{formatDateTime(event.date)}
												</Typography.T5>
											</div>
											<div className="w-full rounded-[6px] bg-gray-active-1 px-3.5 py-1.5">
												<Typography.T3 className="text-primary-500 font-medium">
													{event.description}
												</Typography.T3>
											</div>
										</div>
									</div>
								</li>
							);
						})}
					</ol>
				)}
			</div>
		</div>
	);
}

interface EventActor {
	name: string;
	avatar: string | null;
}

/**
 * Who made the change: the member's photo or initials, the app's mark for a
 * system event (no actor), or a person icon for a member we can't name.
 */
function EventAvatar({
	actorId,
	actor,
}: {
	actorId: string | null;
	actor: EventActor | null | undefined;
}) {
	if (actorId === null) {
		return (
			<span
				role="img"
				aria-label="System"
				className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-500"
			>
				<Icon name="chatboq-logo" size={16} />
			</span>
		);
	}
	if (!actor) {
		return (
			<Avatar
				size="lg"
				fallbackType="icon"
				className="shrink-0"
				aria-label="Member"
			/>
		);
	}
	return (
		<Avatar
			size="lg"
			image={actor.avatar ?? ""}
			alt={actor.name}
			fallbackType="text"
			fallbackText={actor.name}
			className="shrink-0"
			aria-label={actor.name}
		/>
	);
}
