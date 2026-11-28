import { Button, Icon, Typography } from "@package/ui";
import {
	ALLOWANCE_USED_PACKS_COPY,
	BALANCE_UNAVAILABLE_COPY,
	BUY_MORE_COPY,
	OUT_OF_AI_COPY,
	SUBSCRIPTION_INACTIVE_COPY,
	WARNING_80_COPY,
} from "../../helpers/ai-actions";
import { ASK_OWNER_COPY } from "../../helpers/token-pack";
import { useBillingAccess } from "../../hooks/custom/use-billing-access";
import { useBillingNavigation } from "../../hooks/custom/use-billing-navigation";
import { useBuyAiActions } from "../../hooks/custom/use-buy-ai-actions";
import { useAiActionsBalance } from "../../hooks/query/use-ai-actions-balance.query";
import type { AiActionsBalance } from "../../types/ai-token.types";

type Tone = "warning" | "alert";

interface BannerState {
	tone: Tone;
	copy: string;
	/** Whether a Buy prompt (or the "ask your Owner" line) belongs to it. */
	buyRail: boolean;
}

/**
 * The state matrix, from `ai_status`, `allowance_alert_level` and the packs.
 * Within allowance reads nothing. `remaining_actions` can be 0 while the
 * status is still `active`, so it is never used to decide.
 */
function bannerState(balance: AiActionsBalance): BannerState | null {
	if (balance.own_key) return null;
	if (balance.ai_status === "paused_subscription_inactive") {
		return {
			tone: "warning",
			copy: SUBSCRIPTION_INACTIVE_COPY,
			buyRail: false,
		};
	}
	if (balance.ai_status === "paused_token_limit") {
		return { tone: "alert", copy: OUT_OF_AI_COPY, buyRail: true };
	}
	if (balance.allowance_alert_level === "limit_reached") {
		return balance.active_pack_count > 0
			? { tone: "warning", copy: ALLOWANCE_USED_PACKS_COPY, buyRail: false }
			: { tone: "alert", copy: OUT_OF_AI_COPY, buyRail: true };
	}
	if (balance.allowance_alert_level === "warning_80") {
		return { tone: "warning", copy: WARNING_80_COPY, buyRail: true };
	}
	return null;
}

const TONE_CLASS: Record<Tone, { box: string; icon: string }> = {
	warning: {
		box: "border-warning-200 bg-warning-25",
		icon: "text-warning-600",
	},
	alert: { box: "border-alert-100 bg-alert-25", icon: "text-alert-500" },
};

/**
 * AI actions banner. On Overview (`action="manage"`) the action opens the AI
 * Actions tab; on the tab (`action="buy"`) buyers get "Buy more AI actions"
 * (the buy dialog) and everyone else the "Ask your Owner or Admin" line. The
 * subscription-inactive state never has a Buy prompt. A balance that cannot
 * be read shows an error with Retry on the tab (the Overview meter has its
 * own).
 */
export function AiActionsBanner({
	action = "manage",
}: {
	action?: "manage" | "buy";
}) {
	const { access, isLoading: accessLoading } = useBillingAccess();
	const { goToAiActionsTab } = useBillingNavigation();
	const balanceQuery = useAiActionsBalance({
		enabled: !accessLoading && access !== "blocked",
	});
	const balance = balanceQuery.data?.data?.data;
	const buy = useBuyAiActions(balance?.can_buy_packs);

	if (balanceQuery.isError && !balance) {
		if (action !== "buy" || balanceQuery.error?.response?.status === 403) {
			return null;
		}
		return (
			<section
				role="alert"
				aria-label="AI balance unavailable"
				className={`flex items-start gap-3 rounded-[12px] border p-5 ${TONE_CLASS.alert.box}`}
			>
				<Icon
					name="alert"
					size={18}
					className={`mt-0.5 shrink-0 ${TONE_CLASS.alert.icon}`}
				/>
				<Typography.T3 className="flex-1 text-gray-800">
					{BALANCE_UNAVAILABLE_COPY}
				</Typography.T3>
				<Button
					variant="secondary"
					size="sm"
					className="w-auto shrink-0"
					disabled={balanceQuery.isFetching}
					onClick={() => balanceQuery.refetch()}
				>
					Retry
				</Button>
			</section>
		);
	}

	const state = balance ? bannerState(balance) : null;
	if (!state) return null;

	const tone = TONE_CLASS[state.tone];
	const alert = state.tone === "alert";
	const showAsk = action === "buy" && state.buyRail && !buy.canBuy;

	return (
		<section
			role={alert ? "alert" : "status"}
			aria-label={alert ? "AI actions used up" : "AI actions"}
			className={`flex flex-wrap items-start gap-3 rounded-[12px] border p-5 sm:flex-nowrap ${tone.box}`}
		>
			<Icon name="alert" size={18} className={`mt-0.5 shrink-0 ${tone.icon}`} />
			<Typography.T3 className="min-w-0 flex-1 basis-64 text-gray-800">
				{state.copy}
				{showAsk && <> {alert ? `${ASK_OWNER_COPY}.` : ASK_OWNER_COPY}</>}
			</Typography.T3>
			{action === "manage" && (
				<Button
					variant="secondary"
					size="sm"
					className="w-auto shrink-0"
					onClick={() => goToAiActionsTab()}
				>
					Manage AI actions
				</Button>
			)}
			{action === "buy" && state.buyRail && buy.canBuy && (
				<Button
					variant="secondary"
					size="sm"
					className="w-auto shrink-0"
					disabled={!buy.ready}
					onClick={buy.open}
				>
					{BUY_MORE_COPY}
				</Button>
			)}
		</section>
	);
}
