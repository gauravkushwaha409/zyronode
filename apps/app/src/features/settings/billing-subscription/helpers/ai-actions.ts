import type { AiActionsBalance } from "../types/ai-token.types";
import { formatActions, formatUtcDate } from "./token-pack";

export const BUY_MORE_COPY = "Buy more AI actions";
export const OWN_KEY_COPY = "Your workspace uses its own AI provider key.";
export const CARRY_OVER_COPY = "Allowance does not carry over; packs do.";
export const BALANCE_UNAVAILABLE_COPY =
	"Couldn't load your AI balance. Try again.";

export const WARNING_80_COPY =
	"You've used 80% of this month's AI actions. Buy more AI actions to avoid a pause.";
export const ALLOWANCE_USED_PACKS_COPY =
	"You've used all of this month's AI actions. AI now uses your packs.";
export const OUT_OF_AI_COPY = "You have used all your AI actions this month.";
/** Assumed — confirm. */
export const SUBSCRIPTION_INACTIVE_COPY =
	"Zyronode AI is unavailable because your workspace subscription is not active.";

/** "386 used / 280 remaining this month" */
export function headlineCopy(balance: AiActionsBalance) {
	return `${formatActions(balance.allowance_used_actions)} used / ${formatActions(balance.remaining_actions)} remaining this month`;
}

/** "Monthly allowance: 386 of 666 left, resets Nov 5, 2026 (UTC)" */
export function allowanceLineCopy(balance: AiActionsBalance) {
	return `Monthly allowance: ${formatActions(balance.allowance_remaining_actions)} of ${formatActions(balance.allowance_actions)} left, resets ${formatUtcDate(balance.cycle_resets_at)}`;
}

/** "Packs: 999 left in 1 active pack" / "Packs: 0 left in 0 active packs" */
export function packsLineCopy(balance: AiActionsBalance) {
	const count = balance.active_pack_count;
	return `Packs: ${formatActions(balance.packs_remaining_actions)} left in ${formatActions(count)} active ${count === 1 ? "pack" : "packs"}`;
}

/** The allowance meter's colour: amber at the 80% level, red at 100%. */
export function meterIndicatorClass(
	level: AiActionsBalance["allowance_alert_level"],
) {
	if (level === "limit_reached") {
		return "**:data-[slot=progress-indicator]:bg-none **:data-[slot=progress-indicator]:bg-alert-500";
	}
	if (level === "warning_80") {
		return "**:data-[slot=progress-indicator]:bg-none **:data-[slot=progress-indicator]:bg-warning-500";
	}
	return "**:data-[slot=progress-indicator]:bg-[url(/images/app/settings/progress-frame.svg)]";
}
