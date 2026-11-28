import { Button, Icon, Typography } from "@package/ui";
import { formatDistanceToNow } from "date-fns";
import { formatMinorUnits, intervalUnit } from "../../helpers/format-money";
import { useBillingAccess } from "../../hooks/custom/use-billing-access";
import { useBillingNavigation } from "../../hooks/custom/use-billing-navigation";
import { useCancelCheckoutAttemptDialog } from "../../hooks/dialog/use-subscription-dialog";
import { useCurrentCheckoutAttempt } from "../../hooks/query/use-current-checkout-attempt.query";

/**
 * Shown to everyone with View billing while a checkout is unfinished;
 * Continue and Cancel are for members with Manage billing only (the server
 * refuses them for anyone else regardless).
 */
export function PaymentPendingCard() {
	const { access, isLoading } = useBillingAccess();
	const { data } = useCurrentCheckoutAttempt({
		enabled: !isLoading && access !== "blocked",
	});
	const { goToCheckout } = useBillingNavigation();
	const cancelDialog = useCancelCheckoutAttemptDialog();

	const attempt = data?.data?.data ?? null;
	if (!attempt) return null;

	const startedAgo = formatDistanceToNow(new Date(attempt.created_at), {
		addSuffix: true,
	});
	const amount = formatMinorUnits(attempt.amount_due, attempt.currency);

	return (
		<section
			aria-label="Payment pending"
			className="flex flex-col gap-4 rounded-[12px] border border-warning-200 bg-warning-25 p-5 sm:flex-row sm:items-center sm:justify-between"
		>
			<div className="flex items-start gap-3">
				<Icon name="alert" size={18} className="mt-0.5 shrink-0 text-warning-600" />
				<div className="flex flex-col gap-1">
					<Typography.T2 weight="semibold" className="text-gray-950">
						Payment pending
					</Typography.T2>
					<Typography.T4 className="text-gray-600">
						{attempt.plan_name} (
						{attempt.interval === "annually" ? "yearly" : "monthly"}){" · "}
						{amount} due today, then renews per {intervalUnit(attempt.interval)}
					</Typography.T4>
					<Typography.T5 className="text-gray-500">
						Started {startedAgo}
					</Typography.T5>
				</div>
			</div>
			{access === "full" && (
				<div className="flex shrink-0 gap-3">
					<Button
						variant="secondary"
						onClick={() =>
							cancelDialog.open({
								attemptUuid: attempt.attempt_uuid,
								planName: attempt.plan_name,
							})
						}
					>
						Cancel
					</Button>
					<Button
						onClick={() =>
							goToCheckout({
								plan: attempt.plan_id,
								attempt: attempt.attempt_uuid,
							})
						}
					>
						Continue
					</Button>
				</div>
			)}
		</section>
	);
}
