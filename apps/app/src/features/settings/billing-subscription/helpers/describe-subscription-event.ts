import type { BillingPlan } from "../types/plan.types";
import type {
	SubscriptionHistoryItem,
	SubscriptionHistoryTransitionType,
} from "../types/subscription-history.types";

export interface SubscriptionHistoryEntry {
	id: string;
	title: string;
	description: string;
	date: string;
}

function planName(
	planId: number | null | undefined,
	plansById: Map<number, BillingPlan>,
) {
	if (planId == null) return "Unknown plan";
	return plansById.get(planId)?.name ?? `Plan #${planId}`;
}

/**
 * Maps the ledger's transition_type (see
 * BillingSubscriptionDomainService._record_history on the backend --
 * every one of these is written from that method's own call sites) to a
 * human-readable title/description. Unlike the old before/after-diff
 * approach, the backend already tells us exactly what happened.
 */
export function describeSubscriptionEvent(
	event: SubscriptionHistoryItem,
	plansById: Map<number, BillingPlan>,
): SubscriptionHistoryEntry {
	const entry = (title: string, description: string) => ({
		id: event.uuid,
		title,
		description,
		date: event.created_at,
	});

	const from = planName(event.from_plan_id, plansById);
	const to = planName(event.to_plan_id, plansById);

	const descriptions: Record<
		SubscriptionHistoryTransitionType,
		() => SubscriptionHistoryEntry
	> = {
		created: () => entry("Organization subscribed", `Started on the ${to} plan`),
		activated: () =>
			entry("Subscription activated", `Subscribed to the ${to} plan`),
		trial_converted: () =>
			entry(
				"Trial converted to paid",
				`The free trial became a paid subscription on the ${to} plan`,
			),
		trial_started: () =>
			entry("Trial started", `Started a free trial on the ${to} plan`),
		trial_extended: () =>
			entry("Trial extended", `The trial on the ${to} plan was extended`),
		trial_expired: () =>
			entry("Trial expired", `Trial ended, moved back to the ${to} plan`),
		upgraded: () => entry("Plan upgraded", `Moved from ${from} to ${to}`),
		downgrade_scheduled: () =>
			entry(
				"Downgrade scheduled",
				`Scheduled to move to the ${to} plan at the end of the billing period`,
			),
		downgrade_cancelled: () =>
			entry(
				"Scheduled downgrade cancelled",
				"The pending plan downgrade was cancelled",
			),
		downgrade_applied: () =>
			entry("Plan downgrade applied", `Moved from ${from} to ${to}`),
		cycle_switched_to_annual: () =>
			entry(
				"Switched to annual billing",
				`Billing cycle changed to yearly on the ${to} plan`,
			),
		cycle_switch_to_monthly_scheduled: () =>
			entry(
				"Monthly billing scheduled",
				"Billing cycle will switch to monthly at the end of the billing period",
			),
		cycle_switch_to_monthly_cancelled: () =>
			entry(
				"Scheduled monthly switch cancelled",
				"The pending switch back to monthly billing was cancelled",
			),
		cycle_switch_to_monthly_applied: () =>
			entry(
				"Monthly billing switch applied",
				`Billing cycle switched back to monthly on the ${to} plan`,
			),
		cancellation_scheduled: () =>
			entry(
				"Cancellation scheduled",
				"Subscription will end at the close of the current billing period",
			),
		resumed: () => entry("Subscription resumed", "Cancellation was reversed"),
		past_due: () => entry("Payment past due", "A payment attempt failed"),
		suspended: () =>
			entry(
				"Subscription suspended",
				"Access was restricted after a failed payment",
			),
		cancelled: () =>
			entry("Subscription cancelled", "The subscription was cancelled"),
		recovered: () =>
			entry("Subscription recovered", "Billing issue was resolved"),
	};

	return (
		descriptions[event.transition_type]?.() ??
		entry("Subscription updated", "Billing details were changed")
	);
}
